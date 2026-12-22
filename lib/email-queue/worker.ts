import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { emailDeliveryAttempts, users, userInvites } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { siteConfig } from "@/sites/config";
import { auth } from "@/lib/auth";

import type { Job, PgBoss } from "pg-boss";

import { sendInviteEmail } from "@/lib/auth/invite-email";
import { sendWelcomeEmail } from "@/lib/auth/welcome-email";
import { findWelcomeLetter } from "@/lib/auth/welcome-email-template";
import {
  findInviteEmailJobTarget,
  markInviteEmailFailed,
  markInviteEmailSubmitted,
} from "@/lib/auth/invite-store";
import { EmailSendError } from "@/lib/email";
import {
  findInviteRetrySendBlocker,
  scheduleInviteEmailRetries,
} from "@/lib/email-delivery/invite-retry";
import { reconcileStoredResendWebhookEvents } from "@/lib/email-delivery/resend-webhook-reconciliation";
import { pruneExpiredResendWebhookEvents } from "@/lib/email-delivery/resend-webhook-store";
import { recordUnsentEmailDeliveryAttempt } from "@/lib/email-delivery/store";
import {
  EMAIL_JOB_PRIORITY,
  getEmailJobId,
  getEmailJobMatch,
  openEmailJobSecret,
  type AccountInviteEmailJobData,
  type EmailJobData,
} from "@/lib/email-queue/email-job";
import {
  EMAIL_DEAD_LETTER_QUEUE,
  EMAIL_QUEUE,
  EMAIL_QUEUE_SCHEMA,
  getEmailQueue,
  isEmailWorkerEnabled,
  RESEND_WEBHOOK_RECONCILIATION_QUEUE,
  RESEND_WEBHOOK_RETENTION_QUEUE,
} from "@/lib/email-queue/queue";

const DAY_IN_SECONDS = 24 * 60 * 60;
const DEFAULT_RATE_LIMIT_DEFER_SECONDS = 2;
/**
 * Quota/rate-limit deferrals re-enqueue the job instead of burning retries,
 * so bound the chain: past this many deferrals the provider limit is treated
 * as a persistent failure and the job falls into the retry/dead-letter cycle.
 * Generous enough for a month of daily-quota rollovers or a long rate-limit
 * burst; anything beyond that needs operational attention, not more waiting.
 */
export const MAX_EMAIL_JOB_DEFERRALS = 30;
export const RESEND_WEBHOOK_RETENTION_CRON = "17 3 * * *";
export const RESEND_WEBHOOK_RECONCILIATION_CRON = "*/5 * * * *";
/**
 * Only the schedules above add jobs to the webhook queues, so checking them at pg-boss's default
 * of every two seconds is wasted work. A scheduled job starts up to this much later. The email
 * queues keep the default because people wait for those messages.
 */
const SCHEDULED_QUEUE_WORK_OPTIONS = { batchSize: 1, pollingIntervalSeconds: 30 } as const;

/** Stored as the completed job's output: the audit trail for the send. */
export type EmailJobResult =
  | { status: "submitted"; providerMessageId: string | null }
  | { status: "skipped"; reason: string }
  | {
      status: "deferred";
      reason: string;
      deferredForSeconds: number;
      replacementJobId: string | null;
    };

/** Stored as the completed dead-letter job's output. */
export type EmailDeadLetterJobResult = { status: "failure_recorded" };

export type EmailWorkerBoss = Pick<PgBoss, "sendAfter" | "getDb">;

const globalForEmailWorker = globalThis as typeof globalThis & {
  __ahpEmailWorkerStarted?: boolean;
};

/**
 * Start the in-process email queue worker. Callers must already be in a
 * long-lived Node.js server; the EMAIL_WORKER_ENABLED gate keeps builds, CI,
 * tests, and scripts from starting pollers, and the globalThis guard keeps dev
 * hot reload from starting duplicates.
 */
export async function startEmailWorker() {
  if (!isEmailWorkerEnabled() || globalForEmailWorker.__ahpEmailWorkerStarted) {
    return;
  }

  globalForEmailWorker.__ahpEmailWorkerStarted = true;

  try {
    const boss = await getEmailQueue();

    await boss.work<EmailJobData, EmailJobResult>(
      EMAIL_QUEUE,
      { batchSize: 1 },
      async (jobs) => await processEmailJob(boss, jobs[0] as Job<EmailJobData>),
    );

    await boss.work<EmailJobData, EmailDeadLetterJobResult>(
      EMAIL_DEAD_LETTER_QUEUE,
      { batchSize: 1 },
      async (jobs) => await processDeadLetteredEmailJob(boss, jobs[0] as Job<EmailJobData>),
    );

    await boss.work(RESEND_WEBHOOK_RETENTION_QUEUE, SCHEDULED_QUEUE_WORK_OPTIONS, async () => ({
      deleted: await pruneExpiredResendWebhookEvents(),
    }));
    await boss.schedule(RESEND_WEBHOOK_RETENTION_QUEUE, RESEND_WEBHOOK_RETENTION_CRON, null, {
      tz: "UTC",
    });

    // Retries are scheduled from stored attempt state after every sweep, so one missed by a
    // crash is scheduled by the next run without another webhook.
    await boss.work(
      RESEND_WEBHOOK_RECONCILIATION_QUEUE,
      SCHEDULED_QUEUE_WORK_OPTIONS,
      async () => ({
        events: await reconcileStoredResendWebhookEvents(),
        inviteRetries: await scheduleInviteEmailRetries(),
      }),
    );
    await boss.schedule(
      RESEND_WEBHOOK_RECONCILIATION_QUEUE,
      RESEND_WEBHOOK_RECONCILIATION_CRON,
      null,
      { tz: "UTC" },
    );

    console.log(
      `[email-queue] Worker started for queues "${EMAIL_QUEUE}", "${EMAIL_DEAD_LETTER_QUEUE}", "${RESEND_WEBHOOK_RETENTION_QUEUE}", and "${RESEND_WEBHOOK_RECONCILIATION_QUEUE}".`,
    );
  } catch (error) {
    globalForEmailWorker.__ahpEmailWorkerStarted = false;
    throw error;
  }
}

/**
 * Process one email job. Returning completes the job (output = the returned
 * result); throwing fails it into pg-boss's bounded-backoff retry cycle and,
 * once retries are exhausted, the dead letter queue. Quota and rate-limit
 * failures do not burn retries: the job completes as "deferred" and an
 * identical job is scheduled for when the provider window reopens.
 */
export async function processEmailJob(
  boss: EmailWorkerBoss,
  job: Job<EmailJobData>,
): Promise<EmailJobResult> {
  const result = await runEmailJob(boss, job);

  // Deferred jobs still need the secret for crash recovery. Expired jobs may
  // already have a retry running, so redact only completed, non-deferred jobs.
  if (result.status !== "deferred" && !job.signal.aborted) {
    await redactEmailJobSecret(boss, job);
  }

  return result;
}

export async function processDeadLetteredEmailJob(
  boss: EmailWorkerBoss,
  job: Job<EmailJobData>,
): Promise<EmailDeadLetterJobResult> {
  const result = await recordEmailJobFailure(job.data);

  if (!job.signal.aborted) {
    await redactEmailJobSecret(boss, job);
  }

  return result;
}

async function recordEmailJobFailure(data: EmailJobData): Promise<EmailDeadLetterJobResult> {
  await recordUnsentEmailDeliveryAttempt(data.attempt.id, { outcome: "failed" });

  switch (data.type) {
    case "password_reset":
      return { status: "failure_recorded" };
    case "account_invite":
      await markInviteEmailFailed(data.inviteId);
      if (data.welcomeAttempt) {
        const welcomeAttempt = data.welcomeAttempt;
        await db.transaction(async (tx) => {
          // Resends change welcome ownership under this same user lock.
          const [user] = await tx
            .select({ id: users.id })
            .from(users)
            .innerJoin(userInvites, eq(userInvites.userId, users.id))
            .where(eq(userInvites.id, data.inviteId))
            .for("update", { of: users });
          if (!user) return;

          await tx
            .update(emailDeliveryAttempts)
            .set({ outcome: "failed" })
            .where(
              and(
                eq(emailDeliveryAttempts.id, welcomeAttempt.id),
                eq(emailDeliveryAttempts.queueJobId, getEmailJobId(data)),
                isNull(emailDeliveryAttempts.submittedAt),
              ),
            );
        });
      }
      console.error(
        `[email-queue] Invite email for invite ${data.inviteId} permanently failed and was dead-lettered; the invite must be re-sent.`,
      );
      return { status: "failure_recorded" };
  }
}

async function runEmailJob(boss: EmailWorkerBoss, job: Job<EmailJobData>): Promise<EmailJobResult> {
  try {
    return await sendEmailForJob(job.data, job.signal);
  } catch (error) {
    const deferral = getProviderQuotaDeferral(error);

    if (!deferral || job.signal.aborted) {
      if (error instanceof EmailSendError && error.code === "monthly_quota_exceeded") {
        // Deferring for weeks would hide the problem; let the job retry and
        // dead-letter so the exhausted monthly quota gets operational action.
        console.error(
          `[email-queue] Resend monthly quota exceeded; job ${job.id} will dead-letter unless the quota resets first.`,
        );
      }

      // On an aborted (expired) job, pg-boss has already scheduled the retry;
      // deferring as well would duplicate the job.
      throw error;
    }

    const deferralCount = (job.data.deferralCount ?? 0) + 1;

    if (deferralCount > MAX_EMAIL_JOB_DEFERRALS) {
      console.error(
        `[email-queue] ${deferral.reason} persisted through ${MAX_EMAIL_JOB_DEFERRALS} deferrals; job ${job.id} now fails into the retry/dead-letter cycle.`,
      );
      throw error;
    }

    const replacementJobId = await boss.sendAfter(
      EMAIL_QUEUE,
      { ...job.data, deferralCount },
      { priority: EMAIL_JOB_PRIORITY[job.data.type] },
      deferral.seconds,
    );

    console.warn(
      `[email-queue] ${deferral.reason}; deferred job ${job.id} for ${deferral.seconds}s as job ${replacementJobId}.`,
    );

    return {
      status: "deferred",
      reason: deferral.reason,
      deferredForSeconds: deferral.seconds,
      replacementJobId,
    };
  }
}

async function sendEmailForJob(data: EmailJobData, signal: AbortSignal): Promise<EmailJobResult> {
  switch (data.type) {
    case "account_invite":
      return await sendAccountInviteEmailJob(data, signal);
    case "password_reset": {
      const [attempt] = await db
        .select()
        .from(emailDeliveryAttempts)
        .where(eq(emailDeliveryAttempts.id, data.attempt.id));
      if (attempt?.submittedAt) return { status: "skipped", reason: "already_submitted" };
      const [user] = await db.select().from(users).where(eq(users.id, data.userId));
      if (user?.status !== "active" || new Date(data.expiresAt) <= new Date())
        return { status: "skipped", reason: "reset_unavailable" };
      const url = openEmailJobSecret(data.secret);
      const token = new URL(url).searchParams.get("token");
      const verification = token
        ? await (
            await auth.$context
          ).internalAdapter.findVerificationValue(`reset-password:${token}`)
        : null;
      if (verification?.value !== user.id || verification.expiresAt.getTime() <= Date.now())
        return { status: "skipped", reason: "reset_unavailable" };
      const result = await sendEmail({
        to: user.email,
        subject: `Reset your ${siteConfig.name} password`,
        text: `Use this link to reset your password. It expires in one hour.\n\n${url}\n\nIf you did not request this, ignore this email.`,
        html: `<p>Use this link to reset your password. It expires in one hour.</p><p><a href="${url.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}">Reset password</a></p><p>If you did not request this, ignore this email.</p>`,
        attempt: data.attempt,
        signal,
      });
      return { status: "submitted", providerMessageId: result?.id ?? null };
    }
  }
}

async function sendAccountInviteEmailJob(
  data: AccountInviteEmailJobData,
  signal: AbortSignal,
): Promise<EmailJobResult> {
  const result = await submitAccountInviteEmail(data, signal);

  if (result.status === "skipped") {
    if (result.reason === "invite_already_submitted") {
      // The attempt was submitted by a run that stopped before it marked the invitation.
      await markInviteEmailSubmitted(data.inviteId);
    } else {
      await recordUnsentEmailDeliveryAttempt(data.attempt.id, {
        outcome: "suppressed",
        skipReason: result.reason,
      });
    }
  }

  return result;
}

async function submitAccountInviteEmail(
  data: AccountInviteEmailJobData,
  signal: AbortSignal,
): Promise<EmailJobResult> {
  let target = await findInviteEmailJobTarget(data.inviteId, data.attempt.id);
  if (!target) return { status: "skipped", reason: "invite_not_found" };
  const unavailableReason = getUnavailableInviteReason(target);
  if (unavailableReason) return { status: "skipped", reason: unavailableReason };

  if (!data.secret) {
    throw new Error(`Email job for invite ${data.inviteId} has no sealed payload secret.`);
  }

  const inviteUrl = openEmailJobSecret(data.secret);

  if (data.welcomeAttempt) {
    const [welcome] = await db
      .select({
        submittedAt: emailDeliveryAttempts.submittedAt,
        outcome: emailDeliveryAttempts.outcome,
      })
      .from(emailDeliveryAttempts)
      .where(eq(emailDeliveryAttempts.id, data.welcomeAttempt.id));

    if (!welcome)
      throw new Error(`Welcome email attempt ${data.welcomeAttempt.id} is unavailable.`);

    if (!welcome.submittedAt && welcome.outcome !== "suppressed") {
      // The job was queued when this person had a letter. Their role or the site's welcome
      // email may have changed since.
      const letter = findWelcomeLetter(target.role);
      if (!letter) {
        await db
          .update(emailDeliveryAttempts)
          .set({ outcome: "suppressed" })
          .where(eq(emailDeliveryAttempts.id, data.welcomeAttempt.id));
      } else {
        await sendWelcomeEmail({
          email: target.email,
          fullName: target.fullName,
          letter,
          platformUrl: inviteUrl,
          attempt: data.welcomeAttempt,
          signal,
        });
      }
    }

    signal.throwIfAborted();
    target = await findInviteEmailJobTarget(data.inviteId, data.attempt.id);
    if (!target) return { status: "skipped", reason: "invite_not_found" };
    const updatedUnavailableReason = getUnavailableInviteReason(target);
    if (updatedUnavailableReason) return { status: "skipped", reason: updatedUnavailableReason };
  }

  // Only automatic retries have an attempt number above 1. A manual resend replaces the
  // invitation, which starts a new delivery at attempt 1.
  if (data.attempt.attemptNumber > 1) {
    const blocker = await findInviteRetrySendBlocker(data.attempt);
    if (blocker) return { status: "skipped", reason: blocker };
  }

  const submission = await sendInviteEmail({
    email: target.email,
    fullName: target.fullName,
    inviteUrl,
    attempt: data.attempt,
    signal,
  });

  if (signal.aborted) {
    // pg-boss expired this job mid-send and will retry it; stop before
    // touching state the retry now owns. The idempotency key reconciles the
    // provider side if this send actually landed.
    throw new Error(`Email job ${data.inviteId} expired during send.`);
  }

  await markInviteEmailSubmitted(data.inviteId);

  return { status: "submitted", providerMessageId: submission?.id ?? null };
}

function getUnavailableInviteReason(
  target: NonNullable<Awaited<ReturnType<typeof findInviteEmailJobTarget>>>,
) {
  if (target.userStatus !== "invited") return "account_not_invited";
  if (target.acceptedAt) return "invite_accepted";
  if (target.revokedAt) return "invite_revoked";
  // Check before decrypting: a recovered send may have an already-redacted secret. The
  // check is per attempt, so an earlier attempt's submission does not stop a retry while a
  // queue retry of this attempt still cannot send it twice.
  if (target.attemptSubmittedAt) return "invite_already_submitted";
  // Also covers superseded invites: creating a new invite expires older ones.
  if (target.expiresAt.getTime() <= Date.now()) return "invite_expired";
  return null;
}

function getProviderQuotaDeferral(error: unknown) {
  if (!(error instanceof EmailSendError)) {
    return null;
  }

  if (error.code === "daily_quota_exceeded") {
    // Resend does not expose an exact reset time, so defer ~24 hours instead
    // of burning retries against a closed window.
    return { reason: "daily_quota_exceeded", seconds: DAY_IN_SECONDS };
  }

  if (error.code === "rate_limit_exceeded") {
    return {
      reason: "rate_limit_exceeded",
      seconds: Math.max(error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_DEFER_SECONDS, 1),
    };
  }

  return null;
}

/**
 * Deferred originals and dead-lettered source rows keep the payload, so redact
 * every settled row for the logical email along with the finishing job. Queued
 * and retrying rows still need the secret, so the state filter skips them.
 */
async function redactEmailJobSecret(boss: EmailWorkerBoss, job: Job<EmailJobData>) {
  if (!("secret" in job.data)) {
    return;
  }

  await boss.getDb().executeSql(
    `UPDATE ${EMAIL_QUEUE_SCHEMA}.job
        SET data = data - 'secret'
      WHERE name IN ($1, $2)
        AND data @> $3::jsonb
        AND (id = $4 OR state IN ('completed', 'failed', 'cancelled'))`,
    [EMAIL_QUEUE, EMAIL_DEAD_LETTER_QUEUE, JSON.stringify(getEmailJobMatch(job.data)), job.id],
  );
}

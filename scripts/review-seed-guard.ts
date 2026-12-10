type ReviewSeedEnv = Partial<
  Record<"NODE_ENV" | "PREVIEW_SEED" | "PREVIEW_SEED_PROJECT" | "RAILWAY_PROJECT_NAME", string>
>;

// Every review account shares one password, so seed them only into the local review database or
// the Railway project named by PREVIEW_SEED_PROJECT. Requiring RAILWAY_PROJECT_NAME to match keeps
// a PREVIEW_SEED copied into any other project, including production, harmless. An unset or empty
// PREVIEW_SEED_PROJECT allows no project.
export function isReviewSeedAllowed(databaseURL: URL, env: ReviewSeedEnv): boolean {
  const isLocalReviewDatabase =
    env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1"].includes(databaseURL.hostname) &&
    databaseURL.pathname === "/homehub_auth_review";
  const previewProject = env.PREVIEW_SEED_PROJECT;
  const isPreview =
    env.PREVIEW_SEED === "true" &&
    Boolean(previewProject) &&
    env.RAILWAY_PROJECT_NAME === previewProject;
  return isLocalReviewDatabase || isPreview;
}

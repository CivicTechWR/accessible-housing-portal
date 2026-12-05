import "server-only";

import { and, count, countDistinct, eq, inArray, like, ne, or } from "drizzle-orm";

import { db } from "@/db";
import {
  emailDeliveries,
  listingImages,
  listings,
  properties,
  userInvites,
  users,
  verifications,
} from "@/db/schema";
import { canDeleteOwnAccount } from "@/lib/policies/account-policy";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The reason this person cannot delete their own account, worded for them. Null when they can. */
export async function findAccountDeletionBlocker(
  userId: string,
  executor: Executor = db,
): Promise<string | null> {
  const [user] = await executor
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, userId));
  if (user && !canDeleteOwnAccount(user)) {
    return "Administrators cannot delete their own account. Another administrator can deactivate it.";
  }

  // Listing photos cascade from their uploader, so deleting this user would also remove photos
  // from other people's listings. The created-by and updated-by columns would reject the delete.
  const [leftover] = await executor
    .select({ propertyId: properties.id })
    .from(properties)
    .leftJoin(listings, eq(listings.propertyId, properties.id))
    .leftJoin(listingImages, eq(listingImages.listingId, listings.id))
    .where(
      and(
        ne(properties.ownerUserId, userId),
        or(
          eq(properties.createdByUserId, userId),
          eq(properties.updatedByUserId, userId),
          eq(listings.createdByUserId, userId),
          eq(listings.updatedByUserId, userId),
          eq(listingImages.uploadedByUserId, userId),
        ),
      ),
    )
    .limit(1);

  return leftover
    ? "This account created, edited or added photos to a listing that belongs to someone else, so it cannot be deleted here. Contact an administrator."
    : null;
}

/** How many properties and listings, in any status, the account takes with it. */
export async function countOwnedListings(userId: string) {
  const [owned] = await db
    .select({ properties: countDistinct(properties.id), listings: count(listings.id) })
    .from(properties)
    .leftJoin(listings, eq(listings.propertyId, properties.id))
    .where(eq(properties.ownerUserId, userId));
  return owned ?? { properties: 0, listings: 0 };
}

/**
 * Deletes the records that do not cascade from the `users` row. Run it in the transaction that
 * deletes the user, after `findAccountDeletionBlocker` has returned null.
 */
export async function deleteRecordsBeforeUser(userId: string, executor: Executor) {
  // Saving a listing locks its property first. Taking the locks in the same order keeps an
  // administrator's edit from deadlocking with this.
  const owned = await executor
    .select({ id: properties.id })
    .from(properties)
    .where(eq(properties.ownerUserId, userId))
    .for("update");
  const propertyIds = owned.map((property) => property.id);
  await executor.delete(listings).where(inArray(listings.propertyId, propertyIds));
  await executor.delete(properties).where(inArray(properties.id, propertyIds));

  // An invitation email's source is the invitation. A welcome or reset email's source is the user.
  await executor
    .delete(emailDeliveries)
    .where(
      or(
        eq(emailDeliveries.sourceEntityId, userId),
        inArray(
          emailDeliveries.sourceEntityId,
          executor
            .select({ id: userInvites.id })
            .from(userInvites)
            .where(eq(userInvites.userId, userId)),
        ),
      ),
    );

  // The value is the user id, or for an unfinished passkey setup, JSON that contains it.
  await executor.delete(verifications).where(like(verifications.value, `%${userId}%`));
}

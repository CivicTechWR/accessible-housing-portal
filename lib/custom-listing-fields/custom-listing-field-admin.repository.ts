import "server-only";

import { desc, eq, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { customListingFields } from "@/db/schema";
import type { AdminActor } from "@/lib/auth/admin-actor";

export const adminCustomListingFieldColumns = {
  id: customListingFields.id,
  key: customListingFields.key,
  label: customListingFields.label,
  description: customListingFields.description,
  fieldType: customListingFields.fieldType,
  category: customListingFields.category,
  appliesTo: customListingFields.appliesTo,
  helpText: customListingFields.helpText,
  placeholder: customListingFields.placeholder,
  isPublic: customListingFields.isPublic,
  isAccessibilityFeature: customListingFields.isAccessibilityFeature,
  isFilterable: customListingFields.isFilterable,
  isRequired: customListingFields.isRequired,
  sortOrder: customListingFields.sortOrder,
  options: customListingFields.options,
  createdAt: customListingFields.createdAt,
  updatedAt: customListingFields.updatedAt,
};

export async function findAdminCustomListingFields(
  _actor: AdminActor,
  input: { where?: SQL<unknown> },
) {
  return db
    .select(adminCustomListingFieldColumns)
    .from(customListingFields)
    .where(input.where)
    .orderBy(
      desc(customListingFields.category),
      customListingFields.sortOrder,
      customListingFields.key,
    );
}

export async function findAdminCustomListingFieldById(_actor: AdminActor, fieldId: string) {
  const [field] = await db
    .select(adminCustomListingFieldColumns)
    .from(customListingFields)
    .where(eq(customListingFields.id, fieldId))
    .limit(1);

  return field ?? null;
}

export async function findCustomListingFieldByKey(_actor: AdminActor, key: string) {
  const [field] = await db
    .select({
      id: customListingFields.id,
      key: customListingFields.key,
    })
    .from(customListingFields)
    .where(eq(customListingFields.key, key))
    .limit(1);

  return field ?? null;
}

export async function createCustomListingField(
  actor: AdminActor,
  input: {
    key: string;
    label: string;
    description?: string | null;
    fieldType: typeof customListingFields.$inferInsert.fieldType;
    category: string;
    appliesTo: typeof customListingFields.$inferInsert.appliesTo;
    helpText?: string | null;
    placeholder?: string | null;
    isPublic: boolean;
    isAccessibilityFeature: boolean;
    isFilterable: boolean;
    isRequired: boolean;
    sortOrder: number;
    options?: typeof customListingFields.$inferInsert.options;
  },
) {
  const [field] = await db
    .insert(customListingFields)
    .values({
      key: input.key,
      label: input.label,
      description: input.description ?? null,
      fieldType: input.fieldType,
      category: input.category,
      appliesTo: input.appliesTo,
      helpText: input.helpText ?? null,
      placeholder: input.placeholder ?? null,
      isPublic: input.isPublic,
      isAccessibilityFeature: input.isAccessibilityFeature,
      isFilterable: input.isFilterable,
      isRequired: input.isRequired,
      sortOrder: input.sortOrder,
      options: input.options ?? null,
      createdByUserId: actor.userId,
      updatedByUserId: actor.userId,
    })
    .returning({ id: customListingFields.id });

  return field ?? null;
}

export async function updateCustomListingFieldById(
  actor: AdminActor,
  input: {
    fieldId: string;
    key?: string;
    label?: string;
    description?: string | null;
    fieldType?: typeof customListingFields.$inferInsert.fieldType;
    category?: string;
    appliesTo?: typeof customListingFields.$inferInsert.appliesTo;
    helpText?: string | null;
    placeholder?: string | null;
    isPublic?: boolean;
    isAccessibilityFeature?: boolean;
    isFilterable?: boolean;
    isRequired?: boolean;
    sortOrder?: number;
    options?: typeof customListingFields.$inferInsert.options;
  },
) {
  const [field] = await db
    .update(customListingFields)
    .set({
      key: input.key,
      label: input.label,
      description: input.description,
      fieldType: input.fieldType,
      category: input.category,
      appliesTo: input.appliesTo,
      helpText: input.helpText,
      placeholder: input.placeholder,
      isPublic: input.isPublic,
      isAccessibilityFeature: input.isAccessibilityFeature,
      isFilterable: input.isFilterable,
      isRequired: input.isRequired,
      sortOrder: input.sortOrder,
      options: input.options,
      updatedByUserId: actor.userId,
    })
    .where(eq(customListingFields.id, input.fieldId))
    .returning({ id: customListingFields.id });

  return field ?? null;
}

export async function reorderCustomListingFields(
  actor: AdminActor,
  input: {
    category: string;
    fields: Array<{
      id: string;
      sortOrder: number;
    }>;
  },
) {
  return db.transaction(async (tx) => {
    const categoryFields = await tx
      .select(adminCustomListingFieldColumns)
      .from(customListingFields)
      .where(eq(customListingFields.category, input.category));

    const requestedIds = new Set(input.fields.map((field) => field.id));
    const requestedSortOrders = new Set(input.fields.map((field) => field.sortOrder));
    const expectedSortOrders = new Set(input.fields.map((_, index) => index + 1));
    const includesEveryCategoryField =
      requestedIds.size === categoryFields.length &&
      categoryFields.every((field) => requestedIds.has(field.id));
    const hasContiguousSortOrder = input.fields.every((field) =>
      expectedSortOrders.has(field.sortOrder),
    );

    if (
      requestedIds.size !== input.fields.length ||
      requestedSortOrders.size !== input.fields.length ||
      !hasContiguousSortOrder ||
      !includesEveryCategoryField
    ) {
      return null;
    }

    for (const field of input.fields) {
      await tx
        .update(customListingFields)
        .set({
          sortOrder: field.sortOrder,
          updatedByUserId: actor.userId,
        })
        .where(eq(customListingFields.id, field.id));
    }

    return tx
      .select(adminCustomListingFieldColumns)
      .from(customListingFields)
      .where(eq(customListingFields.category, input.category))
      .orderBy(customListingFields.sortOrder, customListingFields.key);
  });
}

export async function deleteCustomListingFieldById(_actor: AdminActor, fieldId: string) {
  const [field] = await db
    .delete(customListingFields)
    .where(eq(customListingFields.id, fieldId))
    .returning({ id: customListingFields.id });

  return field ?? null;
}

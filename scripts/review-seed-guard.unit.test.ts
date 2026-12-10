import { describe, expect, it } from "@jest/globals";
import { isReviewSeedAllowed } from "./review-seed-guard";

const railwayDatabase = new URL(
  "postgresql://postgres:secret@postgres.railway.internal:5432/railway",
);

describe("isReviewSeedAllowed", () => {
  it.each([
    [
      "PREVIEW_SEED_PROJECT is unset",
      { PREVIEW_SEED: "true", RAILWAY_PROJECT_NAME: "home-hub-previews" },
    ],
    [
      "PREVIEW_SEED_PROJECT and RAILWAY_PROJECT_NAME are both empty",
      { PREVIEW_SEED: "true", PREVIEW_SEED_PROJECT: "", RAILWAY_PROJECT_NAME: "" },
    ],
    ["PREVIEW_SEED_PROJECT and RAILWAY_PROJECT_NAME are both unset", { PREVIEW_SEED: "true" }],
    [
      "PREVIEW_SEED is not true",
      {
        PREVIEW_SEED: "false",
        PREVIEW_SEED_PROJECT: "home-hub-previews",
        RAILWAY_PROJECT_NAME: "home-hub-previews",
      },
    ],
    [
      "the preview variables are copied into production",
      {
        NODE_ENV: "production",
        PREVIEW_SEED: "true",
        PREVIEW_SEED_PROJECT: "home-hub-previews",
        RAILWAY_PROJECT_NAME: "home-hub-production",
      },
    ],
  ])("refuses when %s", (_, env) => {
    expect(isReviewSeedAllowed(railwayDatabase, env)).toBe(false);
  });

  it("allows the project named by PREVIEW_SEED_PROJECT", () => {
    expect(
      isReviewSeedAllowed(railwayDatabase, {
        NODE_ENV: "production",
        PREVIEW_SEED: "true",
        PREVIEW_SEED_PROJECT: "home-hub-previews",
        RAILWAY_PROJECT_NAME: "home-hub-previews",
      }),
    ).toBe(true);
  });
});

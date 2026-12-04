/**
 * @jest-environment node
 */
// Project conventions that a linter can't express, checked against the file tree.
import { describe, expect, it } from "@jest/globals";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(__dirname, "..");

function walk(directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** `app/(admin)/admin/users/page.tsx` becomes `/admin/users`; `[id]` becomes `:id`. */
function routeOf(pageFile: string) {
  const segments = relative("app", pageFile)
    .split(sep)
    .slice(0, -1)
    .filter((segment) => !segment.startsWith("("))
    .map((segment) => (segment.startsWith("[") ? ":param" : segment));
  return `/${segments.join("/")}`;
}

function matchesRoute(path: string, route: string) {
  const pattern = route
    .split("/")
    .map((segment) => (segment === ":param" ? "[^/]+" : segment))
    .join("/");
  return new RegExp(`^${pattern}$`).test(path);
}

describe("e2e/pages.ts", () => {
  // Read as text: importing it would pull the seed data and database settings into Jest.
  const source = readFileSync(join(root, "e2e/pages.ts"), "utf8");
  const registeredPaths = [...source.matchAll(/\bpath:\s*[`"']([^`"']+)[`"']/g)].map((match) =>
    (match[1] ?? "").replace(/\?.*$/, "").replace(/\$\{[^}]+\}/g, "x"),
  );

  it("lists every page under app/, so each gets a screenshot and the 320px reflow check", () => {
    const routes = walk("app")
      .filter((file) => file.endsWith(`${sep}page.tsx`) || file === join("app", "page.tsx"))
      .map(routeOf);
    const missing = routes.filter(
      (route) => !registeredPaths.some((path) => matchesRoute(path, route)),
    );

    expect(routes.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});

describe("media queries", () => {
  it("has one media-query hook, lib/useMediaQuery.ts", () => {
    // shadcn components generate hooks/use-mobile.ts. Point them at the shared hook instead.
    const duplicates = ["app", "components", "lib", "hooks"]
      .flatMap((directory) => {
        try {
          return walk(directory);
        } catch {
          return [];
        }
      })
      .filter((file) => /\.(ts|tsx)$/.test(file) && !file.startsWith(join("lib", "useMediaQuery")))
      .filter(
        (file) =>
          /use-?(is-?)?mobile|use-?media-?query/i.test(file) ||
          /function\s+use(IsMobile|MediaQuery)\b/.test(readFileSync(join(root, file), "utf8")),
      );

    expect(duplicates).toEqual([]);
  });
});

/**
 * @jest-environment node
 */
// Project conventions that a linter can't express, checked against the file tree.
import { describe, it } from "@jest/globals";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(__dirname, "..");

function walk(directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** `app/(admin)/admin/users/page.tsx` becomes `/admin/users`; `[id]` becomes `:param`. */
function routeOf(pageFile: string) {
  const segments = relative("app", pageFile)
    .split(sep)
    .slice(0, -1)
    .filter((segment) => !segment.startsWith("("))
    .map((segment) => (segment.startsWith("[") ? ":param" : segment));
  return `/${segments.join("/")}`;
}

function matchesRoute(path: string, route: string) {
  const routeSegments = route.split("/");
  const pathSegments = path.split("/");
  return (
    routeSegments.length === pathSegments.length &&
    routeSegments.every(
      (segment, index) =>
        segment === pathSegments[index] || (segment === ":param" && pathSegments[index] !== ""),
    )
  );
}

describe("e2e/pages.ts", () => {
  it("lists every page under app/, so each gets a screenshot and the 320px reflow check", () => {
    // Read as text: importing it would pull the seed data and database settings into Jest.
    const source = readFileSync(join(root, "e2e/pages.ts"), "utf8");
    const registeredPaths = [...source.matchAll(/\bpath:\s*[`"']([^`"']+)[`"']/g)].map((match) =>
      (match[1] ?? "").replace(/\?.*$/, "").replace(/\$\{[^}]+\}/g, "x"),
    );
    const routes = walk("app")
      .filter((file) => file.endsWith(`${sep}page.tsx`) || file === join("app", "page.tsx"))
      .map(routeOf);
    // A path that is a static page's own entry can't also stand in for a dynamic sibling:
    // `/admin/users` must not satisfy `/admin/[section]`.
    const dynamicPaths = registeredPaths.filter((path) => !routes.includes(path));
    const missing = routes.filter((route) =>
      route.includes(":param")
        ? !dynamicPaths.some((path) => matchesRoute(path, route))
        : !registeredPaths.includes(route),
    );

    if (routes.length === 0) throw new Error("Found no pages under app/.");
    if (missing.length > 0) {
      throw new Error(`Add an entry to PAGES in e2e/pages.ts for: ${missing.join(", ")}`);
    }
  });
});

describe("media queries", () => {
  it("calls matchMedia only in lib/useMediaQuery.ts", () => {
    const callers = ["app", "components", "lib", "hooks"]
      .flatMap((directory) => {
        try {
          return walk(directory);
        } catch {
          return [];
        }
      })
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .filter((file) => file !== join("lib", "useMediaQuery.ts"))
      .filter((file) => /\bmatchMedia\b/.test(readFileSync(join(root, file), "utf8")));

    if (callers.length > 0) {
      throw new Error(
        `Use the useMediaQuery hook from lib/useMediaQuery.ts instead of matchMedia in: ${callers.join(", ")}. ` +
          "shadcn generates hooks/use-mobile.ts for some components. Point them at the shared hook and delete it.",
      );
    }
  });
});

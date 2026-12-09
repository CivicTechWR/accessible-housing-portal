// Fails when db/schema.ts has changes that no migration under drizzle/ carries.
// Runs `drizzle-kit generate` and passes only if it reports no schema changes. The exit code
// can't be used: drizzle-kit exits 0 after an error, and a rename is an error here because it
// needs an interactive prompt.

const { execFileSync } = require("node:child_process");

const output = execFileSync("npx", ["drizzle-kit", "generate"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
  // drizzle.config.ts requires DATABASE_URL, but generating never connects.
  env: { DATABASE_URL: "postgresql://unused", ...process.env },
});

if (output.includes("No schema changes")) {
  console.log("Migrations match db/schema.ts.");
} else {
  console.error(output);
  console.error("db/schema.ts has changes that no migration under drizzle/ carries.");
  console.error(
    "drizzle-kit either wrote the missing migration or stopped with the error above. " +
      "Review the SQL under drizzle/ and commit it. For a rename, run `npm run db:generate` " +
      "in a terminal and answer its prompt.",
  );
  process.exitCode = 1;
}

// Fails when db/schema.ts has changes that no migration under drizzle/ carries.
// Runs `drizzle-kit generate`, which writes a migration only when the schema and the latest
// snapshot differ, then checks that it wrote nothing. Needs DATABASE_URL set (any value:
// generating never connects).

const { execFileSync } = require("node:child_process");

execFileSync("npx", ["drizzle-kit", "generate"], { stdio: ["ignore", "ignore", "inherit"] });

const changes = execFileSync("git", ["status", "--porcelain", "--", "drizzle"], {
  encoding: "utf8",
}).trim();

if (changes) {
  console.error("db/schema.ts and the migrations under drizzle/ disagree:");
  console.error(changes);
  console.error("Run `npm run db:generate`, review the SQL it writes, and commit it.");
  process.exitCode = 1;
} else {
  console.log("Migrations match db/schema.ts.");
}

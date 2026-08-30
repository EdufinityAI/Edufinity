import { readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { neon } from "@neondatabase/serverless";

const environmentFile = process.argv[2];
if (!environmentFile) throw new Error("Pass the temporary Neon environment file path as the first argument.");

const databaseUrl = readFileSync(environmentFile, "utf8")
  .split(/\r?\n/)
  .find((line) => line.startsWith("DATABASE_URL="))
  ?.slice("DATABASE_URL=".length)
  .replace(/^['"]|['"]$/g, "");
rmSync(environmentFile, { force: true });
if (!databaseUrl) throw new Error("DATABASE_URL was not supplied for the linked Neon branch.");

const sql = neon(databaseUrl);
const migration = readFileSync("db/migrations/0001_discussions.sql", "utf8");
for (const statement of migration.split(/;\s*(?:\r?\n|$)/).map((part) => part.trim()).filter(Boolean)) {
  await sql.query(statement);
}

const result = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["test", "--", "src/app.integration.test.ts"], {
  stdio: "inherit",
  env: { ...process.env, INTEGRATION_DATABASE_URL: databaseUrl },
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);

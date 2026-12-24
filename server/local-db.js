import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";

mkdirSync(".local", { recursive: true, mode: 0o700 });
const key = ".local/password";
if (!existsSync(key))
  writeFileSync(key, randomBytes(32).toString("hex"), {
    flag: "wx",
    mode: 0o600,
  });
const databaseDir = resolve(".local/data");
const cluster = new EmbeddedPostgres({
  databaseDir,
  persistent: true,
  user: "sweety",
  password: readFileSync(key, "utf8"),
  port: 55432,
  authMethod: "scram-sha-256",
  autoRehydrateSymlinks: true,
  postgresFlags: ["-h", "127.0.0.1"],
});
if (!existsSync(databaseDir + "/PG_VERSION")) await cluster.initialise();
await cluster.start();
console.log("Sweety PostgreSQL ready on 127.0.0.1:55432");
if (process.argv.includes("--demo")) {
  // Never seed a configured external database from the quick start.
  process.env.DATABASE_URL = "";
  await import("./migrate.js");
  await import("./seed.js");
  await import("./index.js");
}

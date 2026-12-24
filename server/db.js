import { existsSync, readFileSync } from "node:fs";
import pg from "pg";
if (existsSync(".env")) process.loadEnvFile();
export const pool = new pg.Pool({
  ...(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: "127.0.0.1",
        port: 55432,
        database: "postgres",
        user: "sweety",
        password: readFileSync(".local/password", "utf8"),
      }),
  options: "-c timezone=UTC",
  allowExitOnIdle: true,
});

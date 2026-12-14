/**
 * Pushes the Prisma SQLite schema (`prisma/schema.prisma`) to a Turso / libSQL database.
 *
 * Usage:
 *   npm run turso:push
 *
 * Reads TURSO_DATABASE_URL and TURSO_AUTH_TOKEN from process.env (falling back
 * to .env.local and .env if unset).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

function loadEnvFile(filename: string) {
  const filePath = path.join(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    console.error("Missing TURSO_DATABASE_URL. Run `vercel env pull .env.local` or set it in .env.local.");
    process.exit(1);
  }

  const client = createClient({ url, authToken });

  const existing = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream_%';"
  );

  if (existing.rows.length > 0) {
    console.log(
      `Turso database already has ${existing.rows.length} table(s). Skipping initial schema push to avoid data loss.`
    );
    client.close();
    return;
  }

  console.log("Generating SQLite schema DDL from prisma/schema.prisma...");
  const ddl = execFileSync(
    "npx",
    [
      "prisma",
      "migrate",
      "diff",
      "--from-empty",
      "--to-schema-datamodel",
      "prisma/schema.prisma",
      "--script",
    ],
    { encoding: "utf8" }
  );

  console.log("Applying schema to Turso...");
  await client.executeMultiple(ddl);

  const after = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream_%';"
  );
  console.log(`Done! Created ${after.rows.length} table(s) in Turso.`);
  client.close();
}

main().catch((err) => {
  console.error("Failed to push schema to Turso:", err);
  process.exit(1);
});

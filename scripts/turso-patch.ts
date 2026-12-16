/**
 * Patches a Turso / libSQL database to match `prisma/schema.prisma`.
 *
 * 1. Applies any unrecorded `prisma/migrations/<name>/migration.sql` files
 *    (tracked in `_turso_migrations`). If a statement reports that a column,
 *    table, or index already exists, it is treated as already applied.
 * 2. Diffs live Turso tables, columns, and indexes against `prisma/schema.prisma`
 *    and creates any missing tables, columns, or indexes.
 *
 * Usage:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/turso-patch.ts [--dry-run]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";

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

function isAlreadyExistsError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    /duplicate column name/i.test(msg) ||
    /already exists/i.test(msg)
  );
}

async function applyPendingMigrations(client: Client, dryRun: boolean) {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS "_turso_migrations" (
      "name" TEXT PRIMARY KEY,
      "appliedAt" TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
  if (!fs.existsSync(migrationsDir)) return;

  const appliedRes = await client.execute(`SELECT "name" FROM "_turso_migrations";`);
  const applied = new Set(appliedRes.rows.map((r) => String(r.name)));

  const entries = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const dirName of entries) {
    if (applied.has(dirName)) continue;
    const sqlPath = path.join(migrationsDir, dirName, "migration.sql");
    if (!fs.existsSync(sqlPath)) continue;

    const sql = fs.readFileSync(sqlPath, "utf8").trim();
    if (!sql) continue;

    console.log(`[migration] ${dryRun ? "(dry-run) would apply" : "applying"} ${dirName}`);
    if (dryRun) continue;

    const statements = sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      try {
        await client.execute(`${stmt};`);
      } catch (err) {
        if (isAlreadyExistsError(err)) {
          console.log(`  ↳ skipped (already exists): ${stmt.split("\n")[0]}`);
        } else {
          throw err;
        }
      }
    }

    await client.execute({
      sql: `INSERT OR IGNORE INTO "_turso_migrations" ("name") VALUES (?);`,
      args: [dirName],
    });
  }
}

interface ParsedSchema {
  tables: Map<string, { createSql: string; columns: { name: string; defSql: string }[] }>;
  indexes: { name: string; createSql: string }[];
}

function parsePrismaDdl(ddl: string): ParsedSchema {
  const tables = new Map<string, { createSql: string; columns: { name: string; defSql: string }[] }>();
  const indexes: { name: string; createSql: string }[] = [];

  const tableRegex = /CREATE TABLE "([^"]+)" \(([\s\S]*?)\n\);/g;
  let m: RegExpExecArray | null;
  while ((m = tableRegex.exec(ddl)) !== null) {
    const tableName = m[1];
    const body = m[2];
    const createSql = m[0];
    const columns: { name: string; defSql: string }[] = [];

    for (const rawLine of body.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (!trimmed.startsWith('"')) continue;
      const colName = trimmed.split('"')[1];
      const defSql = trimmed.replace(/,\s*$/, "");
      columns.push({ name: colName, defSql });
    }

    tables.set(tableName, { createSql, columns });
  }

  const indexRegex = /CREATE (?:UNIQUE )?INDEX "([^"]+)" ON [^;]+;/g;
  while ((m = indexRegex.exec(ddl)) !== null) {
    indexes.push({ name: m[1], createSql: m[0] });
  }

  return { tables, indexes };
}

async function syncSchemaDrift(client: Client, dryRun: boolean) {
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

  const { tables, indexes } = parsePrismaDdl(ddl);

  const existingTablesRes = await client.execute(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream_%';`
  );
  const existingTables = new Set(existingTablesRes.rows.map((r) => String(r.name)));

  const existingIndexesRes = await client.execute(
    `SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%';`
  );
  const existingIndexes = new Set(existingIndexesRes.rows.map((r) => String(r.name)));

  let patchCount = 0;

  for (const [tableName, table] of tables.entries()) {
    if (!existingTables.has(tableName)) {
      patchCount++;
      console.log(`[drift] ${dryRun ? "(dry-run) missing table" : "creating table"}: ${tableName}`);
      if (!dryRun) {
        await client.execute(table.createSql);
      }
      continue;
    }

    const colInfo = await client.execute(`PRAGMA table_info("${tableName}");`);
    const existingCols = new Set(colInfo.rows.map((r) => String(r.name)));

    for (const col of table.columns) {
      if (!existingCols.has(col.name)) {
        patchCount++;
        const alterSql = `ALTER TABLE "${tableName}" ADD COLUMN ${col.defSql};`;
        console.log(`[drift] ${dryRun ? "(dry-run) missing column" : "adding column"}: ${tableName}.${col.name}`);
        if (!dryRun) {
          try {
            await client.execute(alterSql);
          } catch (err) {
            console.error(
              `Failed to run: ${alterSql}\nTip: SQLite requires added columns to be nullable or have a DEFAULT value.`
            );
            throw err;
          }
        }
      }
    }
  }

  for (const idx of indexes) {
    if (!existingIndexes.has(idx.name)) {
      patchCount++;
      console.log(`[drift] ${dryRun ? "(dry-run) missing index" : "creating index"}: ${idx.name}`);
      if (!dryRun) {
        await client.execute(idx.createSql);
      }
    }
  }

  if (patchCount === 0) {
    console.log("Turso schema is up to date with prisma/schema.prisma.");
  } else {
    console.log(
      dryRun
        ? `Found ${patchCount} schema drift item(s) (dry-run, no changes applied).`
        : `Patched ${patchCount} schema drift item(s) in Turso.`
    );
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    console.error("Missing TURSO_DATABASE_URL. Set it in .env.local or .env.");
    process.exit(1);
  }

  const client = createClient({ url, authToken });
  try {
    await applyPendingMigrations(client, dryRun);
    await syncSchemaDrift(client, dryRun);
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error("Turso patch failed:", err);
  process.exit(1);
});

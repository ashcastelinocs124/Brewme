import "../lib/loadDotenv";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "pg";

const PASSWORD = process.env.SUPABASE_DB_PASSWORD;
if (!PASSWORD) {
  console.error("SUPABASE_DB_PASSWORD must be set");
  process.exit(1);
}

const PROJECT_REF = "hiswtujobyfeqhhfgxkq";

const candidates: { name: string; cfg: any }[] = [
  {
    name: "direct (db.<ref>.supabase.co)",
    cfg: {
      host: `db.${PROJECT_REF}.supabase.co`,
      port: 5432,
      user: "postgres",
      database: "postgres",
      password: PASSWORD,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    },
  },
];

for (const cluster of ["aws-0", "aws-1", "aws-2"]) {
  for (const region of ["us-east-2", "us-east-1", "us-west-1"]) {
    for (const port of [5432, 6543]) {
      candidates.push({
        name: `pooler ${cluster}-${region}:${port}`,
        cfg: {
          host: `${cluster}-${region}.pooler.supabase.com`,
          port,
          user: `postgres.${PROJECT_REF}`,
          database: "postgres",
          password: PASSWORD,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 6000,
        },
      });
    }
  }
}

async function tryConnect() {
  for (const c of candidates) {
    const client = new Client(c.cfg);
    try {
      process.stdout.write(`  trying ${c.name}... `);
      await client.connect();
      console.log("OK");
      return client;
    } catch (e: any) {
      console.log(`fail [${e.code ?? "?"}] ${(e.message ?? "").slice(0, 120)}`);
      try { await client.end(); } catch {}
    }
  }
  throw new Error("All connection candidates failed");
}

async function main() {
  console.log("Connecting...");
  const client = await tryConnect();

  const dir = resolve(process.cwd(), "supabase/migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  console.log(`Found ${files.length} migration files.`);

  for (const f of files) {
    const sql = readFileSync(resolve(dir, f), "utf8");
    process.stdout.write(`Applying ${f}... `);
    try {
      await client.query(sql);
      console.log("OK");
    } catch (e: any) {
      console.log("FAIL");
      console.error(e.message);
      if (/already exists|duplicate/i.test(e.message)) {
        console.log("  (idempotent — already applied, continuing)");
        continue;
      }
      throw e;
    }
  }

  // Verify tables
  const { rows } = await client.query(`
    select table_name from information_schema.tables
    where table_schema = 'public'
    and table_name in ('menu_items','modifier_groups','modifiers','orders','order_items','escalations')
    order by table_name
  `);
  console.log(`\nTables present: ${rows.map((r) => r.table_name).join(", ")}`);
  if (rows.length !== 6) console.warn("Expected 6 tables, got " + rows.length);

  await client.end();
  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

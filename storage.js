import { readFileSync } from 'node:fs';
import { Client } from '@keboola/query-service';

// Optional dev-only: load .env when present.
try { (await import('dotenv')).default.config(); } catch { /* not installed in production */ }

const branchId = process.env.BRANCH_ID;
const workspaceId = JSON.parse(
  readFileSync(process.env.KBC_WORKSPACE_MANIFEST_PATH, 'utf8'),
).workspaceId;

const client = new Client({
  baseUrl: process.env.QUERY_SERVICE_URL,
  token: process.env.KBC_TOKEN,
});

export async function select(sql) {
  const [result] = await client.executeQuery({
    branchId,
    workspaceId,
    statements: [sql],
  });
  const cols = result.columns.map((c) => c.name);
  return result.data.map((row) =>
    Object.fromEntries(cols.map((name, i) => [name, row[i]])),
  );
}

export async function execute(sql) {
  await client.executeQuery({
    branchId,
    workspaceId,
    statements: [sql],
  });
}

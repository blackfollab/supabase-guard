// guard.js — enforces fixed values in Supabase. Idempotent; safe to run repeatedly.
// Reads SUPABASE_URL + SUPABASE_SERVICE_KEY from environment.

const SUPABASE_URL = process.env.SUPABASE_URL;
const KEY          = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables.');
  process.exit(1);
}

/* ============================================================
   GUARDS — each entry locks one (table, row, column) to a value.
   ============================================================ */
const GUARDS = [
  {
    table: 'crypto_addresses',
    pk: 'id',
    id: 'ca2f154f-7edd-4ce9-8471-4f50c7bb5d54',
    column: 'address',
    expected: 'TBgKaYXeSHofwGgndg3b4pGHtRMFnE612y',
  },
  {
    table: 'crypto_addresses',
    pk: 'id',
    id: '6c595dde-abae-4ec5-9d09-02fe77411c96',
    column: 'address',
    expected: '12PxKRtTtKvxnV8oqfQuBBRkDEHt9bkDv1',
  },
  {
    table: 'crypto_addresses',
    pk: 'id',
    id: '15e39a26-5923-4cce-ab97-4aae95f3656f',
    column: 'address',
    expected: '0x24a1ca4dd7d0b3eaba95640dfe39eab4f4db38d2',
  },
];

/* --------------------------- internals --------------------------- */
const HDR = {
  apikey: KEY,
  Authorization: 'Bearer ' + KEY,
  'Content-Type': 'application/json',
};

async function readColumn(g) {
  const url = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(g.table)}` +
              `?${encodeURIComponent(g.pk)}=eq.${encodeURIComponent(g.id)}` +
              `&select=${encodeURIComponent(g.column)}`;
  const res = await fetch(url, { headers: HDR });
  if (!res.ok) throw new Error(`read ${res.status}: ${await res.text()}`);
  const rows = await res.json();
  if (!rows.length) throw new Error(`row ${g.pk}=${g.id} not found in ${g.table}`);
  return rows[0][g.column];
}

async function writeColumn(g, value) {
  const url = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(g.table)}` +
              `?${encodeURIComponent(g.pk)}=eq.${encodeURIComponent(g.id)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { ...HDR, Prefer: 'return=minimal' },
    body: JSON.stringify({ [g.column]: value }),
  });
  if (!res.ok) throw new Error(`write ${res.status}: ${await res.text()}`);
}

async function tick(g) {
  const current = await readColumn(g);
  if (current === g.expected) {
    console.log(`✓ ${g.table}.${g.column} (${g.id}) = ${JSON.stringify(current)}`);
    return false;
  }
  console.log(`DRIFT ${g.table}.${g.column} (${g.id}): ${JSON.stringify(current)} -> ${JSON.stringify(g.expected)}`);
  await writeColumn(g, g.expected);
  console.log(`  reverted.`);
  return true;
}

(async () => {
  console.log(`[${new Date().toISOString()}] guarding ${GUARDS.length} value(s)`);
  let failed = 0, fixed = 0;
  for (const g of GUARDS) {
    try { if (await tick(g)) fixed++; }
    catch (e) { console.error(`✗ ${g.table}.${g.column} (${g.id}): ${e.message}`); failed++; }
  }
  if (failed) { console.error(`${failed} guard(s) failed.`); process.exit(1); }
  console.log(`done — ${fixed} reverted.`);
})();

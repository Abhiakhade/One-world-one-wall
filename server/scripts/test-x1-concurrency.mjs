import assert from "node:assert/strict";

const BASE_URL = process.env.API_BASE_URL || "http://localhost:4000/api";
const TOKENS = (process.env.TEST_BEARER_TOKENS || "")
  .split(",")
  .map((t) => t.trim())
  .filter(Boolean);

if (TOKENS.length < 2) {
  console.error(
    'Set TEST_BEARER_TOKENS="token1,token2,..." (at least 2 distinct Supabase user JWTs).',
  );
  process.exit(1);
}

const responses = await Promise.all(
  TOKENS.map((token) =>
    fetch(`${BASE_URL}/pricing/reserve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).then(async (r) => ({ status: r.status, body: await r.json() })),
  ),
);

const reserved = responses
  .filter((r) => r.status === 201 && r.body?.reservation)
  .map((r) => r.body.reservation);

const sequences = reserved.map((r) => r.sequenceNumber);
const uniqueSequences = new Set(sequences);

assert.equal(
  sequences.length,
  uniqueSequences.size,
  "Duplicate sequence numbers allocated!",
);
for (const r of reserved) {
  assert.equal(
    r.amountPaise,
    r.sequenceNumber * 100,
    `Price mismatch on #${r.sequenceNumber}`,
  );
}

console.log("Concurrency check passed:", reserved);

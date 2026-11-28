import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { neon } from "@neondatabase/serverless";

import { testDatabaseUrl } from "./testDatabase.ts";

const sql = neon(testDatabaseUrl());

async function isolatedBucket(t) {
  const bucket = "auth-integration-" + randomUUID();
  t.after(async () => { await sql`delete from auth_rate_events where bucket = ${bucket}`; });
  return bucket;
}

async function reserve(bucket, email = true) {
  const [row] = await sql`select * from reserve_auth_attempt(${bucket}, ${email})`;
  return row;
}

test("parallel admissions stop at five per email and twenty per IP", async (t) => {
  for (const [email, capacity] of [[true, 5], [false, 20]]) {
    const bucket = await isolatedBucket(t);
    const rows = await Promise.all(Array.from({ length: capacity + 3 }, () => reserve(bucket, email)));
    assert.equal(rows.filter(row => row.attempt_id).length, capacity);
    const rejected = rows.filter(row => !row.attempt_id);
    assert.equal(rejected.length, 3);
    for (const row of rejected) assert.ok(row.retry_after >= 1 && row.retry_after <= 900);
  }
});

test("only expired attempts leave the sliding window", async (t) => {
  const bucket = await isolatedBucket(t);
  await sql`insert into auth_rate_events (bucket, occurred_at, pending)
    select ${bucket}, now() - interval '14 minutes', false from generate_series(1,4)`;
  await sql`insert into auth_rate_events (bucket, occurred_at, pending)
    values (${bucket}, now() - interval '15 minutes', false)`;
  assert.ok((await reserve(bucket)).attempt_id);
  const second = await reserve(bucket);
  assert.equal(second.attempt_id, null);
  assert.ok(second.retry_after >= 1 && second.retry_after <= 60);
});

test("success resets completed failures while preserving other pending checks", async (t) => {
  const bucket = await isolatedBucket(t);
  const failed = await reserve(bucket);
  await sql`select finish_auth_attempt(${bucket}, ${failed.attempt_id}, 'failure')`;
  const success = await reserve(bucket);
  const pending = await reserve(bucket);
  await sql`select finish_auth_attempt(${bucket}, ${success.attempt_id}, 'success')`;
  assert.deepEqual(await sql`select id, pending from auth_rate_events where bucket=${bucket}`,
    [{ id: pending.attempt_id, pending: true }]);
  await sql`select finish_auth_attempt(${bucket}, ${pending.attempt_id}, 'cancel')`;
  assert.equal((await sql`select id from auth_rate_events where bucket=${bucket}`).length, 0);
});

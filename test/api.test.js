import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import bcrypt from "bcrypt";
import { app } from "../server/app.js";
import { pool } from "../server/db.js";

const accounts = [];
async function signup() {
  const client = request.agent(app);
  const user = {
    name: "Tester",
    email: randomUUID() + "@example.test",
    password: "Testing123!",
  };
  await client.post("/api/register").send(user).expect(200);
  accounts.push(user.email);
  return { client, user };
}
after(async () => {
  await pool.query("DELETE FROM users WHERE email=ANY($1)", [accounts]);
  await pool.end();
});
const path = "/api/readings";
const entry = { date: "2024-03-15", slot: 0, value: 100 };
const report = (c, period = "daily") =>
  c.get("/api/reports").query({ date: entry.date, period }).expect(200);

test("hashes passwords, rejects duplicates, revokes sessions and allows login", async () => {
  const { client, user } = await signup();
  const {
    rows: [row],
  } = await pool.query("SELECT password_hash FROM users WHERE email=$1", [
    user.email,
  ]);
  assert.ok(await bcrypt.compare(user.password, row.password_hash));
  await client
    .post("/api/register")
    .send({ ...user, email: user.email.toUpperCase() })
    .expect(409);
  await client.post("/api/logout").send({}).expect(204);
  await client.get(path).expect(401);
  await client
    .post("/api/login")
    .send({ ...user, password: "incorrect" })
    .expect(401);
  await client.post("/api/login").send(user).expect(200);
  await client
    .get("/api/me")
    .expect(200, { name: user.name, email: user.email });
});
test("rejects invalid dates, slots, missing, fractional and out-of-range values", async () => {
  const { client } = await signup();
  for (const change of [
    { date: "2023-02-29" },
    { date: "2999-10-10" },
    { slot: 4 },
    { slot: -1 },
    { value: null },
    { value: 39 },
    { value: 600.5 },
    { value: 101.5 },
    { value: 601 },
    { value: "120" },
  ])
    await client
      .post(path)
      .send({ ...entry, ...change })
      .expect(400);
  assert.equal((await report(client)).body.count, 0);
});
test("enforces uniqueness under races and the four-slot limit on creates and edits", async () => {
  const { client } = await signup();
  const post = () => client.post(path).send(entry);
  const responses = await Promise.all([post(), post()]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  for (const slot of [1, 2, 3])
    await client
      .post(path)
      .send({ ...entry, slot })
      .expect(201);
  assert.match((await post()).body.error, /only 4/);
  const id = responses.find((r) => r.status === 201).body.id;
  await client
    .put(path + "/" + id)
    .send({ ...entry, slot: 2 })
    .expect(409);
  await client
    .put(path + "/" + id)
    .send({ ...entry, value: 40 })
    .expect(200);
});
test("isolates users on list, report, update and delete", async () => {
  const { client: a } = await signup(),
    { client: b } = await signup();
  const { body } = await a.post(path).send(entry).expect(201);
  const url = path + "/" + body.id;
  assert.deepEqual((await b.get(path)).body.items, []);
  assert.equal((await report(b)).body.average, null);
  await b.put(url).send(entry).expect(404);
  await b.delete(url).expect(404);
  await a
    .put(url)
    .send({ ...entry, slot: 3, value: 600 })
    .expect(200);
  assert.equal((await report(a)).body.highest, 600);
  await a.delete(url).expect(204);
  assert.equal((await report(a)).body.count, 0);
});
test("calculates daily, month-to-date and previous leap month, paginates newest first", async () => {
  const { client } = await signup();
  for (const [date, slot, value] of [
    ["2024-01-31", 0, 99],
    ["2024-02-01", 0, 80],
    ["2024-02-29", 0, 90],
    ["2024-03-01", 0, 101],
    [entry.date, 1, 130],
    [entry.date, 0, 100],
    ["2024-03-16", 0, 600],
  ])
    await client.post(path).send({ date, slot, value }).expect(201);
  const daily = (await report(client)).body;
  assert.deepEqual(
    daily.items.map((r) => r.slot),
    [0, 1],
  );
  assert.equal(daily.average, 115);
  const mtd = (await report(client, "mtd")).body;
  assert.deepEqual(
    [mtd.count, mtd.highest, mtd.lowest, mtd.average],
    [3, 130, 100, 110.3],
  );
  const month = (await report(client, "monthly")).body;
  assert.deepEqual(
    [month.start, month.end, month.count, month.average],
    ["2024-02-01", "2024-02-29", 2, 85],
  );
  assert.equal(
    (await client.get(path + "?page=2&limit=1")).body.items[0].value,
    100,
  );
});

test("trend groups by date and respects the selected 30-day window", async () => {
  const { client } = await signup();
  for (const [date, slot, value] of [
    ["2024-02-14", 0, 99],
    ["2024-02-15", 0, 110],
    [entry.date, 0, 100],
    [entry.date, 1, 111],
    ["2024-03-16", 0, 200],
  ])
    await client.post(path).send({ date, slot, value }).expect(201);
  await client.get("/api/trend?date=" + entry.date).expect(200, [
    { date: "2024-02-15", average: 110 },
    { date: entry.date, average: 105.5 },
  ]);
});

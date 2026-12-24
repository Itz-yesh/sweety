import { Router } from "express";
import { pool } from "./db.js";
import { slots, validate, today, validDay } from "../shared.js";

export const readings = Router();
const fields = "id, day::text AS date, slot, value";
function positiveInt(value) {
  return typeof value === "string" && /^[1-9]\d{0,8}$/.test(value);
}
readings.get("/readings", async (req, res) => {
  const { page = "1", limit = "20" } = req.query;
  if (!positiveInt(page) || !positiveInt(limit) || Number(limit) > 100)
    return res
      .status(400)
      .json({ error: "Use a positive page and a limit of 1–100." });
  const { rows } = await pool.query(
    `SELECT ${fields} FROM readings WHERE user_id=$1 ORDER BY day DESC,slot LIMIT $2 OFFSET $3`,
    [req.user.id, Number(limit) + 1, (page - 1) * limit],
  );
  res.json({
    items: rows.slice(0, Number(limit)),
    hasMore: rows.length > limit,
  });
});
readings.param("id", (req, res, next, id) => {
  if (!positiveInt(id))
    return res.status(400).json({ error: "Invalid reading ID." });
  next();
});
const missing = (res) => res.status(404).json({ error: "Reading not found." });
async function save(req, res) {
  const error = validate(req.body ?? {});
  if (error) return res.status(400).json({ error });
  const { date, slot, value } = req.body;
  const { id } = req.params;
  const params = [req.user.id, date, slot, value];
  try {
    const result = id
      ? await pool.query(
          `UPDATE readings SET day=$2,slot=$3,value=$4 WHERE user_id=$1 AND id=$5 RETURNING ${fields}`,
          [...params, id],
        )
      : await pool.query(
          `INSERT INTO readings(user_id,day,slot,value) VALUES ($1,$2,$3,$4) RETURNING ${fields}`,
          params,
        );
    if (!result.rowCount) return missing(res);
    res.status(id ? 200 : 201).json(result.rows[0]);
  } catch (e) {
    // Four possible slots plus a unique key also enforce the daily cap under concurrent writes.
    if (e.code !== "23505") throw e;
    const { rowCount } = await pool.query(
      "SELECT slot FROM readings WHERE user_id=$1 AND day=$2 AND id<>$3",
      [req.user.id, date, id || 0],
    );
    res.status(409).json({
      error:
        rowCount === 4
          ? "You can add only 4 readings per day."
          : `You already have a reading for ${slots[slot]} on this date.`,
    });
  }
}
readings.post("/readings", save);
readings.put("/readings/:id", save);
readings.delete("/readings/:id", async (req, res) => {
  const result = await pool.query(
    "DELETE FROM readings WHERE id=$1 AND user_id=$2",
    [req.params.id, req.user.id],
  );
  if (!result.rowCount) return missing(res);
  res.sendStatus(204);
});
readings.get("/reports", async (req, res) => {
  const { date = today(), period = "daily" } = req.query;
  if (
    !validDay(date) ||
    date > today() ||
    !["daily", "mtd", "monthly"].includes(period)
  )
    return res
      .status(400)
      .json({ error: "Select a valid date and report period." });
  const first = date.slice(0, 8) + "01";
  let start = period === "daily" ? date : first,
    end = date;
  if (period === "monthly") {
    end = new Date(Date.parse(first) - 86400000).toISOString().slice(0, 10);
    start = end.slice(0, 8) + "01";
  }
  const { rows: items } = await pool.query(
    `SELECT ${fields} FROM readings WHERE user_id=$1 AND day BETWEEN $2 AND $3 ORDER BY day,slot`,
    [req.user.id, start, end],
  );
  const values = items.map((r) => r.value);
  const count = items.length;
  res.json({
    start,
    end,
    items,
    count,
    highest: count ? Math.max(...values) : null,
    lowest: count ? Math.min(...values) : null,
    average: count
      ? Math.round((values.reduce((a, b) => a + b, 0) * 10) / count) / 10
      : null,
  });
});

readings.get("/trend", async (req, res) => {
  const { date = today() } = req.query;
  if (!validDay(date) || date > today())
    return res.status(400).json({ error: "Invalid end date." });
  const { rows } = await pool.query(
    `
 SELECT day::text AS date, round(avg(value),1)::float AS average FROM readings
 WHERE user_id=$1 AND day BETWEEN $2::date - 29 AND $2::date
 GROUP BY day ORDER BY day`,
    [req.user.id, date],
  );
  res.json(rows);
});

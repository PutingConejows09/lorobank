const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { pool } = require("../db");

const router = express.Router();

router.post("/", async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Object.keys(body).length === 0)
    return res.status(400).json({ error: "Body must be a non-empty JSON object" });

  const id = uuidv4();
  const source = req.headers["x-source"] || req.headers["origin"] || req.ip || "unknown";
  await pool.query(
    `INSERT INTO json_records (id, source, payload) VALUES ($1,$2,$3)`,
    [id, source, JSON.stringify(body)]
  );
  res.status(201).json({ message: "JSON received", id });
});

router.get("/", async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const page = parseInt(req.query.page) || 1;
  const offset = (page - 1) * limit;
  const { rows } = await pool.query(
    `SELECT id, source, payload, received_at FROM json_records ORDER BY received_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  const { rows: countRows } = await pool.query(`SELECT COUNT(*) FROM json_records`);
  res.json({ total: parseInt(countRows[0].count), page, limit, records: rows });
});

router.get("/:id", async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM json_records WHERE id=$1`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(rows[0]);
});

router.delete("/:id", async (req, res) => {
  const { rowCount } = await pool.query(`DELETE FROM json_records WHERE id=$1`, [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: "Not found" });
  res.json({ message: "Deleted", id: req.params.id });
});

module.exports = router;

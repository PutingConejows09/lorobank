const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { pool } = require("../db");

const router = express.Router();

router.post("/", async (req, res) => {
  const { message, rating, category, name, email, metadata } = req.body;
  if (!message || !message.trim())
    return res.status(400).json({ error: "'message' is required" });
  if (rating !== undefined && (isNaN(Number(rating)) || Number(rating) < 1 || Number(rating) > 5))
    return res.status(400).json({ error: "'rating' must be 1–5" });

  const id = uuidv4();
  await pool.query(
    `INSERT INTO feedback (id, name, email, category, rating, message, metadata) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [id, name || null, email || null, category || "general", rating ? Number(rating) : null, message.trim(), metadata ? JSON.stringify(metadata) : null]
  );
  res.status(201).json({ message: "Feedback received. Thank you!", id });
});

router.get("/", async (req, res) => {
  const { category, minRating, limit = 50, page = 1 } = req.query;
  let where = [];
  let params = [];
  if (category) { params.push(category); where.push(`category=$${params.length}`); }
  if (minRating) { params.push(Number(minRating)); where.push(`rating>=$${params.length}`); }
  const whereClause = where.length ? "WHERE " + where.join(" AND ") : "";

  const offset = (Number(page) - 1) * Number(limit);
  params.push(Number(limit), offset);
  const { rows } = await pool.query(
    `SELECT id, name, email, category, rating, message, submitted_at FROM feedback ${whereClause} ORDER BY submitted_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const { rows: stats } = await pool.query(`SELECT COUNT(*), AVG(rating) FROM feedback`);
  res.json({
    total: parseInt(stats[0].count),
    averageRating: stats[0].avg ? parseFloat(stats[0].avg).toFixed(2) : null,
    feedback: rows
  });
});

router.get("/:id", async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM feedback WHERE id=$1`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(rows[0]);
});

router.delete("/:id", async (req, res) => {
  const { rowCount } = await pool.query(`DELETE FROM feedback WHERE id=$1`, [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: "Not found" });
  res.json({ message: "Deleted", id: req.params.id });
});

module.exports = router;

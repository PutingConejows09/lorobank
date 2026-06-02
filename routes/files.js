const express = require("express");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const { pool } = require("../db");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// POST /files/upload
router.post("/upload", upload.array("files", 10), async (req, res) => {
  if (!req.files || req.files.length === 0)
    return res.status(400).json({ error: "No files uploaded. Use field name: 'files'" });

  const uploaded = [];
  for (const file of req.files) {
    const id = uuidv4();
    await pool.query(
      `INSERT INTO files (id, original_name, mimetype, size, label, data) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, file.originalname, file.mimetype, file.size, req.body.label || null, file.buffer]
    );
    uploaded.push({ id, originalName: file.originalname, size: file.size, mimetype: file.mimetype });
  }

  res.status(201).json({ message: "Upload successful", files: uploaded });
});

// GET /files — list
router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, original_name, mimetype, size, label, uploaded_at FROM files ORDER BY uploaded_at DESC`
  );
  res.json({ count: rows.length, files: rows });
});

// GET /files/:id — download
router.get("/:id", async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM files WHERE id=$1`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "File not found" });
  const file = rows[0];
  res.setHeader("Content-Disposition", `attachment; filename="${file.original_name}"`);
  res.setHeader("Content-Type", file.mimetype);
  res.send(file.data);
});

// DELETE /files/:id
router.delete("/:id", async (req, res) => {
  const { rowCount } = await pool.query(`DELETE FROM files WHERE id=$1`, [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: "File not found" });
  res.json({ message: "Deleted", id: req.params.id });
});

module.exports = router;

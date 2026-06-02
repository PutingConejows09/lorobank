const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      original_name TEXT,
      mimetype TEXT,
      size INTEGER,
      label TEXT,
      data BYTEA,
      uploaded_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS json_records (
      id TEXT PRIMARY KEY,
      source TEXT,
      payload JSONB,
      received_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT,
      category TEXT DEFAULT 'general',
      rating INTEGER,
      message TEXT,
      metadata JSONB,
      submitted_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log("✅ Database ready");
}

module.exports = { pool, initDB };

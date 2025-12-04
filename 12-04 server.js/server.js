const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// PostgreSQL connection
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "myshop",
  password: "1234",
  port: 5432,
});

// Create table if not exists
(async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS shopdb (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        price DECIMAL(10,2) NOT NULL,
        discount_percentage DECIMAL(5,2) DEFAULT 0.00,
        rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
        stock INTEGER DEFAULT 0,
        thumbnail TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("Барааны хүснэгт бэлэн боллоо");
  } catch (err) {
    console.error("Бааз үүсгэхэд алдаа:", err);
  }
})();

app.get("/product", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || "";
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT * FROM shopdb
       WHERE LOWER(title) LIKE LOWER($1)
       ORDER BY id DESC
       LIMIT $2 OFFSET $3`,
      [`%${search}%`, limit, offset]
    );

    const count = await pool.query(`SELECT COUNT(*) FROM shopdb`);

    res.json({
      total: Number(count.rows[0].count),
      products: result.rows,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/product/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM shopdb WHERE id=$1", [
      req.params.id,
    ]);

    if (!result.rows.length)
      return res.status(404).json({ error: "Бараа олдсонгүй" });

    res.json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post("/product", async (req, res) => {
  try {
    const { title, description, category, price, rating, stock, thumbnail } =
      req.body;

    const result = await pool.query(
      `INSERT INTO shopdb 
      (title, description, category, price, rating, stock, thumbnail)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [title, description, category, price, rating, stock, thumbnail]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/product/:id", async (req, res) => {
  try {
    const { title, description, category, price, rating, stock, thumbnail } =
      req.body;

    const result = await pool.query(
      `UPDATE shopdb SET
        title=$1,
        description=$2,
        category=$3,
        price=$4,
        rating=$5,
        stock=$6,
        thumbnail=$7,
        updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [
        title,
        description,
        category,
        price,
        rating,
        stock,
        thumbnail,
        req.params.id,
      ]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/product/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM shopdb WHERE id=$1", [req.params.id]);
    res.json({ message: "Барааг устгалаа" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(4000, () => console.log("Server 4000 дээр аслаа"));

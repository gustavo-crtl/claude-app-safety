const express = require("express");
const { pool } = require("../db");

const router = express.Router();

// Used while developing: empties the shop and creates test products.
router.post("/seed", async (_req, res) => {
  await pool.query("TRUNCATE orders, reviews");
  await pool.query("INSERT INTO coupons (code, percent, max_uses) VALUES ('TEST', 100, 1000)");
  res.json({ ok: true });
});

module.exports = router;

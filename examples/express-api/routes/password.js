const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const { sendMail } = require("../lib/mail");

const router = express.Router();

// "I forgot my password": sends a link by e-mail.
router.post("/forgot", async (req, res) => {
  const { email } = req.body;
  const token = Math.random().toString(36).slice(2);
  await pool.query("UPDATE users SET reset_token = $1 WHERE email = $2", [token, email]);
  await sendMail(email, "New password", `https://${req.headers.host}/new-password?token=${token}`);
  res.json({ ok: true });
});

// Saves the new password.
router.post("/reset", async (req, res) => {
  const { token, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  await pool.query("UPDATE users SET password_hash = $1 WHERE reset_token = $2", [hash, token]);
  res.json({ ok: true });
});

module.exports = router;

const crypto = require("crypto");
const express = require("express");
const router = express.Router();

const db = require("../db/db");
const { checkPasswordStrength } = require("../utils/passwordStrength");

function isValidUsername(username) {
  if (typeof username !== "string") {
    return false;
  }
  if (username.length < 3 || username.length > 20) {
    return false;
  }

  for (let i = 0; i < username.length; i++) {
    const ch = username[i];
    const isUpper = ch >= "A" && ch <= "Z";
    const isLower = ch >= "a" && ch <= "z";
    const isDigit = ch >= "0" && ch <= "9";
    const isUnderscore = ch === "_";

    if (!isUpper && !isLower && !isDigit && !isUnderscore) {
      return false;
    }
  }

  return true;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string" || !storedHash.includes(":")) {
    return false;
  }
  const [salt, originalHex] = storedHash.split(":");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, "hex");

  if (derivedBuf.length !== originalBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

router.post("/password-strength", (req, res) => {
  const { password } = req.body || {};

  if (typeof password !== "string") {
    return res.status(400).json({ error: "password must be a string" });
  }

  const result = checkPasswordStrength(password);
  return res.status(200).json(result);
});

router.post("/signup", async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "username and password are required" });
  }

  const cleanUsername = username.trim();

  if (!isValidUsername(cleanUsername)) {
    return res.status(400).json({
      error: "username must be 3-20 characters (letters, numbers, or underscores only)"
    });
  }

  try {
    const existing = await db.query(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [cleanUsername]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "username is already taken" });
    }

    const strengthCheck = checkPasswordStrength(password);
    if (strengthCheck.strength !== "strong") {
      return res.status(400).json({
        error: "password is too weak",
        feedback: strengthCheck.feedback
      });
    }

    const passwordHash = hashPassword(password);

    const inserted = await db.query(
      `
      INSERT INTO users (username, password_hash)
      VALUES ($1, $2)
      RETURNING id, username, created_at
      `,
      [cleanUsername, passwordHash]
    );

    return res.status(201).json({
      message: "Account created successfully",
      user: inserted.rows[0]
    });
  } catch (err) {
    console.error("POST /api/auth/signup error:", err);
    return res.status(500).json({ error: "database error" });
  }
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "username and password are required" });
  }

  const cleanUsername = username.trim();

  try {
    const result = await db.query(
      "SELECT id, username, password_hash FROM users WHERE username = $1",
      [cleanUsername]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "invalid username or password" });
    }

    const user = result.rows[0];
    const passwordMatches = verifyPassword(password, user.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ error: "invalid username or password" });
    }

    return res.status(200).json({
      message: "Login successful",
      username: user.username,
      role: "user"
    });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return res.status(500).json({ error: "database error" });
  }
});

module.exports = router;
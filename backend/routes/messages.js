/*
- routes/messages.js
- ------------------------------------------------------------
- REST API endpoints for the chat backed by PostgreSQL.
-
-   GET  /api/messages   -> return the chat history (oldest first)
-   POST /api/messages   -> add a new message to the chat history
 */

const express = require("express");
const router = express.Router();

const db = require("../db/db");

const MAX_MESSAGE_LENGTH = 500;

/* ------------------------------------------------------------------
- Endpoint 1: GET /api/messages
- Returns all messages, oldest first.
- Optional query string: /api/messages?limit=20  (returns the last 20)
 *
- Example response (200):
-   { "count": 3, "messages": [ { "id": 1, "sender": "admin", "text": "...", "sent_at": "..." } ] }
- ------------------------------------------------------------------ */
router.get("/", async (req, res) => {
  try {
    let limit = null;

    // Validate the optional "limit" query parameter (never trust user input).
    if (req.query.limit !== undefined) {
      const parsedLimit = Number(req.query.limit);
      if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
        return res
          .status(400)
          .json({ error: "limit must be a positive whole number" });
      }
      limit = parsedLimit;
    }

    let queryText = `
      SELECT m.id, u.username AS sender, m.body AS text, m.sent_at
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      ORDER BY m.sent_at ASC, m.id ASC
    `;
    const params = [];

    if (limit !== null) {
      // Grab the newest `limit` rows, then re-order oldest-first
      queryText = `
        SELECT id, sender, text, sent_at
        FROM (
          SELECT m.id, u.username AS sender, m.body AS text, m.sent_at
          FROM messages m
          JOIN users u ON u.id = m.sender_id
          ORDER BY m.sent_at DESC, m.id DESC
          LIMIT $1
        ) recent
        ORDER BY sent_at ASC, id ASC
      `;
      params.push(limit);
    }

    const result = await db.query(queryText, params);
    res.status(200).json({ count: result.rows.length, messages: result.rows });
  } catch (err) {
    console.error("GET /api/messages error:", err);
    res.status(500).json({ error: "database error" });
  }
});

/* ------------------------------------------------------------------
- Endpoint 2: POST /api/messages
- Body (JSON):  { "sender": "omar", "text": "Hello!" }
 *
- Responses:
-   201 Created     -> { "message": { id, sender, text, sent_at } }
-   400 Bad Request -> { "error": "..." }   (invalid input)
-   404 Not Found   -> { "error": "..." }   (sender is not a known user)
- ------------------------------------------------------------------ */
router.post("/", async (req, res) => {
  const { sender, text } = req.body || {};

  if (typeof sender !== "string" || sender.trim() === "") {
    return res.status(400).json({ error: "sender is required" });
  }
  if (typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ error: "text is required" });
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    return res
      .status(400)
      .json({ error: `text must be at most ${MAX_MESSAGE_LENGTH} characters` });
  }

  const cleanSender = sender.trim();
  const cleanText = text.trim();

  try {
    // 1) Make sure the sender is a real user using a parameterized query
    const userResult = await db.query(
      "SELECT id, username FROM users WHERE username = $1",
      [cleanSender]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "unknown sender" });
    }

    const user = userResult.rows[0];

    // 2) Insert the new message; PostgreSQL sets id and sent_at
    const insertResult = await db.query(
      `
      INSERT INTO messages (sender_id, body)
      VALUES ($1, $2)
      RETURNING id, body AS text, sent_at
      `,
      [user.id, cleanText]
    );

    const inserted = insertResult.rows[0];
    const newMessage = {
      id: inserted.id,
      sender: user.username,
      text: inserted.text,
      sent_at: inserted.sent_at
    };

    res.status(201).json({ message: newMessage });
  } catch (err) {
    console.error("POST /api/messages error:", err);
    res.status(500).json({ error: "database error" });
  }
});

module.exports = router;
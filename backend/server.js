require("dotenv").config();

const path = require("path");
const express = require("express");

const messagesRoutes = require("./routes/messages");
const authRoutes = require("./routes/auth");
const { testConnection } = require("./db/db");

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.json({ limit: "10kb" }));

app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use("/api/messages", messagesRoutes); // implemented for you
app.use("/api/auth", authRoutes);         // YOUR WORK

app.use("/api", (req, res) => {
  res.status(404).json({ error: "endpoint not found" });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "invalid JSON body" });
  }
  console.error(err);
  res.status(500).json({ error: "internal server error" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  testConnection();
});
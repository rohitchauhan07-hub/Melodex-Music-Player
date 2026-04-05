const express     = require("express");
const cors        = require("cors");
const songsRouter   = require("./routes/songs");
const youtubeRouter = require("./routes/youtube");

// Initialize DB
require("./db");

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use("/api/songs",   songsRouter);
app.use("/api/youtube", youtubeRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found." });
});

app.use((err, _req, res, _next) => {
  console.error("Server error:", err.message);
  res.status(500).json({ success: false, error: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`🎵 Melodex API running at http://localhost:${PORT}`);
  console.log(`   GET    /api/songs`);
  console.log(`   POST   /api/songs`);
  console.log(`   PUT    /api/songs/:id`);
  console.log(`   DELETE /api/songs/:id`);
  console.log(`   POST   /api/songs/reset`);
  console.log(`   GET    /api/youtube/info?url=`);
  console.log(`   GET    /api/youtube/stream?v=`);
});

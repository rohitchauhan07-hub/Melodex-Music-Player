const express = require("express");
const router  = express.Router();
const db      = require("../db");

// ── Prepared statements ──────────────────────────────────────────────────────
const stmts = {
  getAll:    db.prepare("SELECT * FROM songs ORDER BY id ASC"),
  getOne:    db.prepare("SELECT * FROM songs WHERE id = ?"),
  insert:    db.prepare("INSERT INTO songs (title, artist, cover, src) VALUES (@title, @artist, @cover, @src)"),
  update:    db.prepare("UPDATE songs SET title=@title, artist=@artist, cover=@cover, src=@src WHERE id=@id"),
  delete:    db.prepare("DELETE FROM songs WHERE id = ?"),
  count:     db.prepare("SELECT COUNT(*) as n FROM songs"),
  deleteAll: db.prepare("DELETE FROM songs"),
  resetSeq:  db.prepare("DELETE FROM sqlite_sequence WHERE name='songs'"),
};

const DEFAULT_SONGS = [
  { title: "Chill Vibes",    artist: "Lo-Fi Beats",         cover: "https://picsum.photos/seed/song1/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { title: "Summer Breeze",  artist: "Acoustic Dreams",      cover: "https://picsum.photos/seed/song2/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { title: "Night Drive",    artist: "Synthwave Collective", cover: "https://picsum.photos/seed/song3/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
  { title: "Morning Coffee", artist: "Jazz Ensemble",        cover: "https://picsum.photos/seed/song4/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
  { title: "Electric Storm", artist: "Rock Legends",         cover: "https://picsum.photos/seed/song5/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3" },
];

// ── Validation ───────────────────────────────────────────────────────────────
function validate(body) {
  const errors = {};
  if (!body.title?.trim())  errors.title  = "Title is required.";
  if (!body.artist?.trim()) errors.artist = "Artist is required.";
  if (!body.src?.trim())    errors.src    = "Audio URL is required.";
  else {
    const src = body.src.trim();
    // Accept: http/https URLs  OR  relative /api/youtube/stream paths
    const isAbsolute = /^https?:\/\//i.test(src);
    const isYtStream = src.startsWith("/api/youtube/stream");
    if (!isAbsolute && !isYtStream)
      errors.src = "Must be a valid URL or a YouTube link.";
  }
  return errors;
}

// ── GET all songs ─────────────────────────────────────────────────────────────
router.get("/", (req, res) => {
  res.json({ success: true, data: stmts.getAll.all() });
});

// ── RESET to defaults — must be BEFORE /:id ────────────────────────────────
router.post("/reset", (req, res) => {
  db.transaction(() => {
    stmts.deleteAll.run();
    stmts.resetSeq.run();
    for (const s of DEFAULT_SONGS) stmts.insert.run(s);
  })();
  res.json({ success: true, data: stmts.getAll.all() });
});

// ── GET one song ──────────────────────────────────────────────────────────────
router.get("/:id", (req, res) => {
  const song = stmts.getOne.get(req.params.id);
  if (!song) return res.status(404).json({ success: false, error: "Song not found." });
  res.json({ success: true, data: song });
});

// ── CREATE song ───────────────────────────────────────────────────────────────
router.post("/", (req, res) => {
  const errors = validate(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

  const { title, artist, src } = req.body;
  const cover = req.body.cover?.trim() ||
    `https://picsum.photos/seed/${encodeURIComponent(title)}/300/300`;

  const result = stmts.insert.run({ title: title.trim(), artist: artist.trim(), cover, src: src.trim() });
  res.status(201).json({ success: true, data: stmts.getOne.get(result.lastInsertRowid) });
});

// ── UPDATE song ───────────────────────────────────────────────────────────────
router.put("/:id", (req, res) => {
  if (!stmts.getOne.get(req.params.id))
    return res.status(404).json({ success: false, error: "Song not found." });

  const errors = validate(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

  const { title, artist, src } = req.body;
  const cover = req.body.cover?.trim() ||
    `https://picsum.photos/seed/${encodeURIComponent(title)}/300/300`;

  stmts.update.run({ id: req.params.id, title: title.trim(), artist: artist.trim(), cover, src: src.trim() });
  res.json({ success: true, data: stmts.getOne.get(req.params.id) });
});

// ── DELETE song ───────────────────────────────────────────────────────────────
router.delete("/:id", (req, res) => {
  const song = stmts.getOne.get(req.params.id);
  if (!song) return res.status(404).json({ success: false, error: "Song not found." });
  if (stmts.count.get().n <= 1)
    return res.status(400).json({ success: false, error: "Cannot delete the last song." });

  stmts.delete.run(req.params.id);
  res.json({ success: true, message: `"${song.title}" deleted.` });
});



module.exports = router;

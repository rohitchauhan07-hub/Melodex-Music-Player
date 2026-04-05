const Database = require("better-sqlite3");
const path = require("path");

const DB_PATH = path.join(__dirname, "music.db");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS songs (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT    NOT NULL,
    artist     TEXT    NOT NULL,
    cover      TEXT    NOT NULL,
    src        TEXT    NOT NULL,
    created_at TEXT    DEFAULT (datetime('now'))
  )
`);

const count = db.prepare("SELECT COUNT(*) as n FROM songs").get().n;

if (count === 0) {
  const insert = db.prepare(
    "INSERT INTO songs (title, artist, cover, src) VALUES (?, ?, ?, ?)"
  );
  const seed = db.transaction((songs) => {
    for (const s of songs) insert.run(s.title, s.artist, s.cover, s.src);
  });
  seed([
    { title: "Chill Vibes",    artist: "Lo-Fi Beats",         cover: "https://picsum.photos/seed/song1/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { title: "Summer Breeze",  artist: "Acoustic Dreams",      cover: "https://picsum.photos/seed/song2/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { title: "Night Drive",    artist: "Synthwave Collective",  cover: "https://picsum.photos/seed/song3/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
    { title: "Morning Coffee", artist: "Jazz Ensemble",         cover: "https://picsum.photos/seed/song4/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
    { title: "Electric Storm", artist: "Rock Legends",          cover: "https://picsum.photos/seed/song5/300/300", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3" },
  ]);
  console.log("✅ Database seeded with 5 default songs.");
}

module.exports = db;

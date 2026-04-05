import React, { useState, useMemo } from "react";

function Playlist({
  songs, currentIndex, isPlaying,
  favorites, recentPlayed,
  onSelect, onToggleFav,
  onAdd, onEdit, onDelete, onReset,
}) {
  const [query, setQuery] = useState("");
  const [tab,   setTab]   = useState("all"); // all | favs | recent

  const recentSongs = useMemo(() =>
    recentPlayed.map((r) => songs.find((s) => s.id === r.id)).filter(Boolean),
    [recentPlayed, songs]
  );

  const displaySongs = useMemo(() => {
    let list = tab === "favs"   ? songs.filter((s) => favorites.includes(s.id))
             : tab === "recent" ? recentSongs
             : songs;
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((s) =>
        s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
      );
    }
    return list;
  }, [tab, query, songs, favorites, recentSongs]);

  return (
    <div className="playlist">
      {/* ── Header row ── */}
      <div className="playlist-header">
        <div className="playlist-tabs">
          {["all", "favs", "recent"].map((t) => (
            <button key={t} className={`tab-btn ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {t === "all" ? `All (${songs.length})` : t === "favs" ? "❤️ Liked" : "🕐 Recent"}
            </button>
          ))}
        </div>
        <div className="playlist-actions">
          <span className="db-badge"><span className="db-dot" />SQLite DB</span>
          <button className="btn btn-primary btn-sm" onClick={onAdd} title="Add new song">
            ➕ Add
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onReset} title="Reset to default songs">
            ↺
          </button>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="search-box">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          placeholder="Search songs or artists…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="search-input"
        />
        {query && <button className="search-clear" onClick={() => setQuery("")}>✕</button>}
      </div>

      {/* ── Song list ── */}
      {displaySongs.length === 0 ? (
        <p className="playlist-empty">
          {tab === "favs" ? "No liked songs yet." : tab === "recent" ? "Nothing played yet." : "No results found."}
        </p>
      ) : (
        <ul>
          {displaySongs.map((song) => {
            const idx    = songs.indexOf(song);
            const active = idx === currentIndex;
            const liked  = favorites.includes(song.id);
            return (
              <li
                key={song.id}
                className={`playlist-item ${active ? "active" : ""}`}
                onClick={() => onSelect(idx)}
              >
                <span className="playlist-num">
                  {active && isPlaying ? "▶" : idx + 1}
                </span>
                <img src={song.cover} alt={song.title} className="playlist-thumb"
                  onError={(e) => { e.target.src = `https://picsum.photos/seed/${song.id}/300/300`; }}
                />
                <div className="playlist-info">
                  <span className="playlist-song-title">{song.title}</span>
                  <span className="playlist-song-artist">{song.artist}</span>
                </div>

                {/* ── Row actions ── */}
                <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    className={`fav-btn ${liked ? "liked" : ""}`}
                    onClick={() => onToggleFav(song.id)}
                    title={liked ? "Unlike" : "Like"}
                  >
                    {liked ? "❤️" : "🤍"}
                  </button>
                  <button
                    className="row-btn edit-btn"
                    onClick={() => onEdit(song)}
                    title="Edit song"
                  >
                    ✏️
                  </button>
                  <button
                    className="row-btn del-btn"
                    onClick={() => onDelete(song)}
                    title="Delete song"
                    disabled={songs.length <= 1}
                  >
                    🗑️
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default Playlist;

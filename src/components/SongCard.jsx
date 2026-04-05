import React from "react";

function SongCard({ song, isPlaying, isFav, onToggleFav, onEdit }) {
  return (
    <div className="song-card">
      <div className={`album-art ${isPlaying ? "spinning" : ""}`}>
        <img
          src={song.cover}
          alt={song.title}
          onError={(e) => { e.target.src = `https://picsum.photos/seed/${song.id}/300/300`; }}
        />
      </div>
      <div className="song-info">
        <div className="song-title-row">
          <h2 className="song-title">{song.title}</h2>
          <button className={`fav-btn card-fav ${isFav ? "liked" : ""}`} onClick={onToggleFav} title={isFav ? "Unlike" : "Like"}>
            {isFav ? "❤️" : "🤍"}
          </button>
          <button className="row-btn edit-btn card-edit" onClick={onEdit} title="Edit this song">✏️</button>
        </div>
        <p className="song-artist">{song.artist}</p>
      </div>
    </div>
  );
}

export default SongCard;

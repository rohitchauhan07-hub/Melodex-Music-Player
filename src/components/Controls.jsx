import React from "react";

function Controls({
  isPlaying, onPlayPause, onPrev, onNext,
  volume, onVolumeChange, muted, onMuteToggle,
  shuffle, onShuffle, repeat, onRepeat,
}) {
  const volPct = muted ? 0 : Math.round(volume * 100);
  const volIcon = muted || volume === 0 ? "🔇" : volume < 0.4 ? "🔈" : volume < 0.75 ? "🔉" : "🔊";

  return (
    <div className="controls">
      <div className="controls-row">
        <button className={`ctrl-btn icon-btn ${shuffle ? "active" : ""}`} onClick={onShuffle} title="Shuffle (S)">
          🔀
        </button>
        <button className="ctrl-btn" onClick={onPrev} title="Previous (←)">⏮</button>
        <button className="ctrl-btn play-btn" onClick={onPlayPause} title={isPlaying ? "Pause (Space)" : "Play (Space)"}>
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button className="ctrl-btn" onClick={onNext} title="Next (→)">⏭</button>
        <button
          className={`ctrl-btn icon-btn ${repeat !== "none" ? "active" : ""}`}
          onClick={onRepeat}
          title={`Repeat: ${repeat}`}
        >
          {repeat === "one" ? "🔂" : "🔁"}
        </button>
      </div>

      <div className="volume-row">
        <button className="ctrl-btn mute-btn" onClick={onMuteToggle} title="Mute (M)">
          {volIcon}
        </button>
        <input
          type="range" min="0" max="1" step="0.02"
          value={muted ? 0 : volume}
          onChange={(e) => { if (muted) onMuteToggle(); onVolumeChange(parseFloat(e.target.value)); }}
          className="volume-slider"
          style={{ "--vol-pct": `${volPct}%` }}
        />
        <span className="vol-pct">{volPct}%</span>
      </div>

      <div className="kbd-shortcuts">
        <span>Space</span><span>Play/Pause</span>
        <span>← →</span><span>Prev/Next</span>
        <span>↑ ↓</span><span>Volume</span>
        <span>M</span><span>Mute</span>
      </div>
    </div>
  );
}

export default Controls;

import React from "react";

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function ProgressBar({ currentTime, duration, onSeek }) {
  const progress = duration ? (currentTime / duration) * 100 : 0;

  function handleClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    onSeek(ratio * duration);
  }

  return (
    <div className="progress-container">
      <span className="time">{formatTime(currentTime)}</span>
      <div className="progress-bar" onClick={handleClick}>
        <div className="progress-fill" style={{ width: `${progress}%` }}>
          <div className="progress-thumb" />
        </div>
      </div>
      <span className="time">{formatTime(duration)}</span>
    </div>
  );
}

export default ProgressBar;

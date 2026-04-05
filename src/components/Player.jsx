import React, { useState, useRef, useEffect, useCallback } from "react";
import useSongs from "../hooks/useSongs";
import SongCard from "./SongCard";
import Controls from "./Controls";
import ProgressBar from "./ProgressBar";
import Playlist from "./Playlist";
import SongModal from "./SongModal";
import DeleteConfirm from "./DeleteConfirm";
import Toast from "./Toast";

const LS_KEY     = "musicplayer_last";
const LS_FAV     = "musicplayer_favs";
const LS_RECENT  = "musicplayer_recent";
const MAX_RECENT = 8;

function loadLS(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function Player({ theme, onThemeToggle }) {
  const { songs, loading, error, addSong, updateSong, deleteSong, resetSongs } = useSongs();
  const saved = loadLS(LS_KEY, {});

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying,    setIsPlaying]    = useState(false);
  const [currentTime,  setCurrentTime]  = useState(0);
  const [duration,     setDuration]     = useState(0);
  const [volume,       setVolume]       = useState(saved.volume ?? 0.8);
  const [muted,        setMuted]        = useState(false);
  const [shuffle,      setShuffle]      = useState(false);
  const [repeat,       setRepeat]       = useState("none");
  const [favorites,    setFavorites]    = useState(() => loadLS(LS_FAV, []));
  const [recentPlayed, setRecentPlayed] = useState(() => loadLS(LS_RECENT, []));
  const [modal,        setModal]        = useState(null);
  const [delSong,      setDelSong]      = useState(null);
  const [toast,        setToast]        = useState(null);
  const [saving,       setSaving]       = useState(false);
  const [pendingIndex, setPendingIndex] = useState(null);

  const audioRef     = useRef(null);
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  const song = songs[currentIndex] ?? null;

  // Navigate to newly added song once songs state updates
  useEffect(() => {
    if (pendingIndex !== null && songs.length > pendingIndex) {
      setCurrentIndex(pendingIndex);
      setIsPlaying(true);
      setPendingIndex(null);
    }
  }, [songs.length, pendingIndex]);

  // Clamp index when songs shrink
  useEffect(() => {
    if (songs.length > 0)
      setCurrentIndex((prev) => Math.min(prev, songs.length - 1));
  }, [songs.length]);

  // Volume / mute
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
    audioRef.current.muted  = muted;
  }, [volume, muted]);

  // Load song whenever src changes
  useEffect(() => {
    if (!song || !audioRef.current) return;
    const audio = audioRef.current;
    audio.src = song.src;
    audio.load();
    setCurrentTime(0);
    setDuration(0);
    if (isPlayingRef.current) audio.play().catch(() => {});
    localStorage.setItem(LS_KEY, JSON.stringify({ index: currentIndex, volume }));
    setRecentPlayed((prev) => {
      const entry    = { id: song.id, ts: Date.now() };
      const filtered = prev.filter((r) => r.id !== entry.id);
      const next     = [entry, ...filtered].slice(0, MAX_RECENT);
      localStorage.setItem(LS_RECENT, JSON.stringify(next));
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song?.src, currentIndex]);

  // Persist volume
  useEffect(() => {
    const s = loadLS(LS_KEY, {});
    localStorage.setItem(LS_KEY, JSON.stringify({ ...s, volume }));
  }, [volume]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (modal || delSong) return;
      if (e.code === "Space")       { e.preventDefault(); handlePlayPause(); }
      else if (e.code === "ArrowRight") handleNext();
      else if (e.code === "ArrowLeft")  handlePrev();
      else if (e.code === "ArrowUp")    { e.preventDefault(); setVolume((v) => Math.min(1, parseFloat((v + 0.05).toFixed(2)))); }
      else if (e.code === "ArrowDown")  { e.preventDefault(); setVolume((v) => Math.max(0, parseFloat((v - 0.05).toFixed(2)))); }
      else if (e.code === "KeyM")   setMuted((m) => !m);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, isPlaying, volume, modal, delSong, songs.length]);

  const getNextIndex = useCallback(() => {
    if (shuffle) {
      let idx;
      do { idx = Math.floor(Math.random() * songs.length); }
      while (idx === currentIndex && songs.length > 1);
      return idx;
    }
    return (currentIndex + 1) % songs.length;
  }, [shuffle, currentIndex, songs.length]);

  function handleEnded() {
    if (repeat === "one") { audioRef.current.currentTime = 0; audioRef.current.play(); }
    else if (repeat === "all" || currentIndex < songs.length - 1) setCurrentIndex(getNextIndex());
    else setIsPlaying(false);
  }

  function handlePlayPause() {
    if (!audioRef.current || !song) return;
    if (isPlaying) { audioRef.current.pause(); } else { audioRef.current.play().catch(() => {}); }
    setIsPlaying((p) => !p);
  }

  function handlePrev() {
    if (currentTime > 3) { audioRef.current.currentTime = 0; }
    else setCurrentIndex((currentIndex - 1 + songs.length) % songs.length);
  }

  function handleNext() { setCurrentIndex(getNextIndex()); }

  function handleSeek(time) {
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }

  function handleRepeat() {
    setRepeat((r) => (r === "none" ? "all" : r === "all" ? "one" : "none"));
  }

  function handleSelect(index) {
    if (index === currentIndex) handlePlayPause();
    else { setCurrentIndex(index); setIsPlaying(true); }
  }

  function toggleFavorite(id) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
      localStorage.setItem(LS_FAV, JSON.stringify(next));
      return next;
    });
  }

  function showToast(message, type = "success") { setToast({ message, type }); }

  async function handleAddSave(data) {
    setSaving(true);
    try {
      await addSong(data);
      const newIndex = songs.length;
      setPendingIndex(newIndex);
      setModal(null);
      showToast(`"${data.title}" added — now playing!`);
    } catch (err) {
      showToast(err.message, "error");
    } finally { setSaving(false); }
  }

  async function handleEditSave(data) {
    setSaving(true);
    try {
      const updated = await updateSong(modal.song.id, data);
      setModal(null);
      showToast(`"${updated.title}" updated successfully!`);
    } catch (err) {
      showToast(err.message, "error");
    } finally { setSaving(false); }
  }

  async function handleDeleteConfirm() {
    const deletedIdx = songs.findIndex((s) => s.id === delSong.id);
    const title      = delSong.title;
    const wasPlaying = isPlaying && deletedIdx === currentIndex;
    if (wasPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    try {
      await deleteSong(delSong.id);
      setCurrentIndex((prev) => {
        if (songs.length <= 1) return 0;
        if (deletedIdx < prev) return prev - 1;
        if (deletedIdx === prev) return Math.min(prev, songs.length - 2);
        return prev;
      });
      setDelSong(null);
      showToast(`"${title}" removed from playlist.`, "info");
    } catch (err) {
      showToast(err.message, "error");
      setDelSong(null);
    }
  }

  async function handleReset() {
    try {
      await resetSongs();
      setCurrentIndex(0);
      setIsPlaying(false);
      audioRef.current?.pause();
      showToast("Playlist reset to defaults.");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  if (loading) {
    return (
      <div className="status-screen">
        <div className="spinner" />
        <p>Connecting to database…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="status-screen status-error">
        <span className="status-icon">⚠️</span>
        <p>Could not reach the server.</p>
        <p className="status-sub">{error}</p>
        <p className="status-hint">Make sure the backend is running:<br /><code>cd server &amp;&amp; npm run dev</code></p>
      </div>
    );
  }

  if (!song) return null;

  return (
    <div className="player-wrapper">
      <div className="player-card">
        <div className="player-header">
          <span className="app-title">🎵 Melodex</span>
          <div className="header-actions">
            <span className="kbd-hint" title="Space=Play  ←→=Skip  ↑↓=Volume  M=Mute">⌨️</span>
            <button className="theme-btn" onClick={onThemeToggle} title="Toggle theme">
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
          </div>
        </div>

        <SongCard
          song={song}
          isPlaying={isPlaying}
          isFav={favorites.includes(song.id)}
          onToggleFav={() => toggleFavorite(song.id)}
          onEdit={() => setModal({ mode: "edit", song })}
        />
        <ProgressBar currentTime={currentTime} duration={duration} onSeek={handleSeek} />
        <Controls
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          onPrev={handlePrev}
          onNext={handleNext}
          volume={volume}
          onVolumeChange={setVolume}
          muted={muted}
          onMuteToggle={() => setMuted((m) => !m)}
          shuffle={shuffle}
          onShuffle={() => setShuffle((s) => !s)}
          repeat={repeat}
          onRepeat={handleRepeat}
        />
      </div>

      <Playlist
        songs={songs}
        currentIndex={currentIndex}
        isPlaying={isPlaying}
        favorites={favorites}
        recentPlayed={recentPlayed}
        onSelect={handleSelect}
        onToggleFav={toggleFavorite}
        onAdd={() => setModal({ mode: "add" })}
        onEdit={(s) => setModal({ mode: "edit", song: s })}
        onDelete={(s) => setDelSong(s)}
        onReset={handleReset}
      />

      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.target.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.target.duration)}
        onEnded={handleEnded}
      />

      {modal?.mode === "add"  && <SongModal saving={saving} onSave={handleAddSave}  onClose={() => setModal(null)} />}
      {modal?.mode === "edit" && <SongModal saving={saving} song={modal.song} onSave={handleEditSave} onClose={() => setModal(null)} />}
      {delSong && <DeleteConfirm song={delSong} onConfirm={handleDeleteConfirm} onCancel={() => setDelSong(null)} />}
      {toast   && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}

export default Player;

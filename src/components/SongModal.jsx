import React, { useState, useEffect, useRef } from "react";

const EMPTY = { title: "", artist: "", cover: "", src: "" };

const PLACEHOLDERS = {
  title:  "e.g. Midnight Rain",
  artist: "e.g. Taylor Swift",
  cover:  "https://picsum.photos/seed/mysong/300/300",
  src:    "https://www.youtube.com/watch?v=... or direct .mp3 URL",
};

function isYouTubeUrl(url) {
  return /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/.+/.test(url.trim())
    && !url.includes("/api/youtube/stream");
}

function SongModal({ song, onSave, onClose, saving = false }) {
  const isEdit = Boolean(song);
  const [form,        setForm]        = useState(isEdit ? { ...song } : { ...EMPTY });
  const [errors,      setErrors]      = useState({});
  const [ytLoading,   setYtLoading]   = useState(false);
  const [ytError,     setYtError]     = useState("");
  const [ytFetched,   setYtFetched]   = useState(false);
  const firstRef = useRef(null);

  useEffect(() => { firstRef.current?.focus(); }, []);

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // ── Auto-fetch YouTube info when a YT URL is pasted into src ───────────────
  async function fetchYouTubeInfo(url) {
    setYtLoading(true);
    setYtError("");
    setYtFetched(false);
    try {
      const res  = await fetch(`/api/youtube/info?url=${encodeURIComponent(url)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Failed to fetch info.");
      const { title, artist, cover, src } = json.data;
      setForm((f) => ({
        ...f,
        title:  f.title  || title,
        artist: f.artist || artist,
        cover:  f.cover  || cover,
        src,   // always replace src with the stream URL
      }));
      setYtFetched(true);
      setErrors({});
    } catch (err) {
      setYtError(err.message);
    } finally {
      setYtLoading(false);
    }
  }

  function handleChange(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    if (field === "src") {
      setYtFetched(false);
      setYtError("");
      // Trigger YouTube fetch only when value looks like a full YT URL
      if (isYouTubeUrl(value)) fetchYouTubeInfo(value);
    }
  }

  // Capture raw paste value before browser can strip the protocol
  function handleSrcPaste(e) {
    e.preventDefault();
    const pasted = (e.clipboardData || window.clipboardData).getData("text").trim();
    setForm((f) => ({ ...f, src: pasted }));
    setErrors((err) => ({ ...err, src: undefined }));
    setYtFetched(false);
    setYtError("");
    if (isYouTubeUrl(pasted)) fetchYouTubeInfo(pasted);
  }

  function validate() {
    const e = {};
    if (!form.title.trim())  e.title  = "Title is required.";
    if (!form.artist.trim()) e.artist = "Artist is required.";
    if (!form.src.trim())    e.src    = "Audio URL is required.";
    else {
      const src = form.src.trim();
      const isAbsolute = /^https?:\/\//i.test(src);
      const isYtStream = src.startsWith("/api/youtube/stream");
      if (!isAbsolute && !isYtStream)
        e.src = "Must be a valid URL or a YouTube link.";
    }
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave({
      title:  form.title.trim(),
      artist: form.artist.trim(),
      cover:  form.cover.trim() || `https://picsum.photos/seed/${encodeURIComponent(form.title)}/300/300`,
      src:    form.src.trim(),
    });
  }

  const coverSrc = form.cover ||
    `https://picsum.photos/seed/${encodeURIComponent(form.title || "new")}/300/300`;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? "✏️ Edit Song" : "➕ Add New Song"}</h2>
          <button className="modal-close" onClick={onClose} title="Close (Esc)">✕</button>
        </div>

        <div className="modal-body">
          {/* ── Live preview ── */}
          <div className="modal-preview">
            <img
              src={coverSrc}
              alt="cover preview"
              onError={(e) => { e.target.src = "https://picsum.photos/seed/default/300/300"; }}
            />
            <div className="modal-preview-info">
              <span className="modal-preview-title">{form.title  || "Song Title"}</span>
              <span className="modal-preview-artist">{form.artist || "Artist Name"}</span>
              {ytFetched && <span className="yt-badge">▶ YouTube</span>}
            </div>
          </div>

          {/* ── YouTube hint ── */}
          <div className="yt-hint">
            <span className="yt-hint-icon">▶️</span>
            <span>Paste a <strong>YouTube URL</strong> in the Audio field — title, artist &amp; cover will auto-fill!</span>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {/* ── Audio / YouTube URL — first so YT auto-fill populates fields below ── */}
            <div className="form-group">
              <label className="form-label">
                Audio / YouTube URL *
                {ytLoading && <span className="yt-fetching"> ⏳ Fetching info…</span>}
                {ytFetched && !ytLoading && <span className="yt-ok"> ✅ YouTube info loaded!</span>}
              </label>
              <input
                type="text"
                className={`form-input ${errors.src ? "input-error" : ytFetched ? "input-ok" : ""}`}
                value={form.src}
                placeholder={PLACEHOLDERS.src}
                onChange={(e) => handleChange("src", e.target.value)}
                onPaste={handleSrcPaste}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                disabled={ytLoading}
              />
              {errors.src   && <span className="form-error">{errors.src}</span>}
              {ytError      && <span className="form-error">⚠️ {ytError}</span>}
            </div>

            {/* ── Other fields ── */}
            {[
              { field: "title",  label: "Song Title *",    ph: PLACEHOLDERS.title  },
              { field: "artist", label: "Artist Name *",   ph: PLACEHOLDERS.artist },
              { field: "cover",  label: "Cover Image URL", ph: PLACEHOLDERS.cover  },
            ].map(({ field, label, ph }) => (
              <div className="form-group" key={field}>
                <label className="form-label">{label}</label>
                <input
                  ref={field === "title" ? firstRef : null}
                  type="text"
                  className={`form-input ${errors[field] ? "input-error" : ""}`}
                  value={form[field]}
                  placeholder={ph}
                  onChange={(e) => handleChange(field, e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                />
                {errors[field] && <span className="form-error">{errors[field]}</span>}
              </div>
            ))}

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving || ytLoading}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving || ytLoading}>
                {saving ? "Saving…" : isEdit ? "Save Changes" : "Add Song"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default SongModal;

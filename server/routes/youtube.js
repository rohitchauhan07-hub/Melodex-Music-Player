const express = require("express");
const router  = express.Router();
const ydl     = require("youtube-dl-exec");
const https   = require("https");
const http    = require("http");

// ── Helper: extract video ID from any YouTube URL ────────────────────────────
function extractVideoId(url) {
  try {
    const u = new URL(url.trim());
    if (u.hostname === "youtu.be")              return u.pathname.slice(1).split("?")[0];
    if (u.hostname.includes("youtube.com"))     return u.searchParams.get("v") || u.pathname.split("/").pop();
  } catch {}
  return null;
}

// ── Helper: get best audio-only format info via yt-dlp ───────────────────────
async function getAudioInfo(videoId) {
  const info = await ydl(`https://www.youtube.com/watch?v=${videoId}`, {
    dumpJson:   true,
    noPlaylist: true,
    noWarnings: true,
  });

  // Pick best audio-only format (prefer m4a for browser compatibility)
  const audioFormats = (info.formats || [])
    .filter((f) => f.acodec !== "none" && f.vcodec === "none" && f.url)
    .sort((a, b) => (b.abr || 0) - (a.abr || 0));

  const m4a  = audioFormats.find((f) => f.ext === "m4a");
  const best = m4a || audioFormats[0];

  if (!best) throw new Error("No audio format found for this video.");

  // Thumbnail — pick highest resolution
  const thumbs = info.thumbnails || [];
  const cover  = thumbs.length
    ? thumbs[thumbs.length - 1].url
    : `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  return {
    title:       info.title,
    artist:      info.uploader || info.channel || "YouTube",
    cover,
    audioUrl:    best.url,
    ext:         best.ext,
    contentLength: best.filesize || best.filesize_approx || null,
  };
}

// ── GET /api/youtube/info?url= ────────────────────────────────────────────────
router.get("/info", async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ success: false, error: "url query param required." });

  const videoId = extractVideoId(url);
  if (!videoId) return res.status(400).json({ success: false, error: "Invalid YouTube URL." });

  try {
    const info = await getAudioInfo(videoId);
    res.json({
      success: true,
      data: {
        title:  info.title,
        artist: info.artist,
        cover:  info.cover,
        // Save only the video ID reference — stream URL is built at play time
        src: `/api/youtube/stream?v=${videoId}`,
      },
    });
  } catch (err) {
    console.error("YouTube info error:", err.message);
    res.status(500).json({ success: false, error: "Could not fetch video info: " + err.message });
  }
});

// ── GET /api/youtube/stream?v=VIDEO_ID ───────────────────────────────────────
// Fetches a fresh audio URL from yt-dlp and proxies it with range support
router.get("/stream", async (req, res) => {
  const { v: videoId } = req.query;
  if (!videoId) return res.status(400).json({ error: "v param required." });

  try {
    const info = await getAudioInfo(videoId);

    const mimeType = info.ext === "m4a" ? "audio/mp4"
                   : info.ext === "webm" ? "audio/webm"
                   : "audio/mpeg";

    // Forward the Range header from the browser to Google's CDN
    const rangeHeader = req.headers["range"];
    const upstreamHeaders = { "User-Agent": "Mozilla/5.0" };
    if (rangeHeader) upstreamHeaders["Range"] = rangeHeader;

    const audioUrl = new URL(info.audioUrl);
    const lib      = audioUrl.protocol === "https:" ? https : http;

    const upstreamReq = lib.get(
      info.audioUrl,
      { headers: upstreamHeaders },
      (upstreamRes) => {
        const status = upstreamRes.statusCode;

        // Pass through 200 or 206 (partial content for range requests)
        res.status(status === 206 ? 206 : 200);
        res.setHeader("Content-Type", mimeType);
        res.setHeader("Accept-Ranges", "bytes");

        if (upstreamRes.headers["content-length"])
          res.setHeader("Content-Length", upstreamRes.headers["content-length"]);
        if (upstreamRes.headers["content-range"])
          res.setHeader("Content-Range", upstreamRes.headers["content-range"]);

        // Allow the React dev server proxy to pass audio through
        res.setHeader("Access-Control-Allow-Origin", "*");

        upstreamRes.pipe(res);
      }
    );

    upstreamReq.on("error", (err) => {
      console.error("Upstream stream error:", err.message);
      if (!res.headersSent) res.status(500).end("Stream error");
    });

    req.on("close", () => upstreamReq.destroy());

  } catch (err) {
    console.error("YouTube stream error:", err.message);
    if (!res.headersSent)
      res.status(500).json({ error: "Could not stream audio: " + err.message });
  }
});

module.exports = router;

import { useState, useEffect, useCallback } from "react";

const BASE = "/api/songs";

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || JSON.stringify(json.errors) || "Request failed");
  return json.data;
}

export default function useSongs() {
  const [songs,   setSongs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchSongs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch(BASE);
      setSongs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSongs(); }, [fetchSongs]);

  const addSong = useCallback(async (data) => {
    const song = await apiFetch(BASE, { method: "POST", body: JSON.stringify(data) });
    setSongs((prev) => [...prev, song]);
    return song;
  }, []);

  const updateSong = useCallback(async (id, data) => {
    const updated = await apiFetch(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(data) });
    setSongs((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  }, []);

  const deleteSong = useCallback(async (id) => {
    await apiFetch(`${BASE}/${id}`, { method: "DELETE" });
    setSongs((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const resetSongs = useCallback(async () => {
    const data = await apiFetch(`${BASE}/reset`, { method: "POST" });
    setSongs(data);
    return data;
  }, []);

  return { songs, loading, error, addSong, updateSong, deleteSong, resetSongs, refetch: fetchSongs };
}

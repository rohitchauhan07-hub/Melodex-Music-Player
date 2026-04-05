import React, { useState } from "react";
import Player from "./components/Player";
import "./App.css";

function App() {
  const [theme, setTheme] = useState(
    localStorage.getItem("musicplayer_theme") || "dark"
  );

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("musicplayer_theme", next);
  }

  return (
    <div className={`app ${theme}`}>
      <Player theme={theme} onThemeToggle={toggleTheme} />
    </div>
  );
}

export default App;

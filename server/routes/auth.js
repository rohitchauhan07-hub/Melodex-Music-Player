const express  = require("express");
const router   = express.Router();
const bcrypt   = require("bcryptjs");
const jwt      = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const db       = require("../db");

const JWT_SECRET   = process.env.JWT_SECRET  || "musicplayer_secret_key_2024";
const GOOGLE_ID    = process.env.GOOGLE_CLIENT_ID || "";
const JWT_EXPIRES  = "7d";
const googleClient = new OAuth2Client(GOOGLE_ID);

const stmts = {
  findByEmail:  db.prepare("SELECT * FROM users WHERE email = ?"),
  findById:     db.prepare("SELECT id, name, email, avatar, created_at FROM users WHERE id = ?"),
  insert:       db.prepare("INSERT INTO users (name, email, password, avatar) VALUES (@name, @email, @password, @avatar)"),
  updateAvatar: db.prepare("UPDATE users SET avatar=@avatar, name=@name WHERE id=@id"),
};

function makeToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

// ── POST /api/auth/signup ─────────────────────────────────────────────────────
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  const errors = {};
  if (!name?.trim())     errors.name     = "Name is required.";
  if (!email?.trim())    errors.email    = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Invalid email address.";
  if (!password)         errors.password = "Password is required.";
  else if (password.length < 6) errors.password = "Password must be at least 6 characters.";
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

  if (stmts.findByEmail.get(email.trim().toLowerCase()))
    return res.status(409).json({ success: false, errors: { email: "Email already registered." } });

  const hashed = await bcrypt.hash(password, 10);
  const result = stmts.insert.run({ name: name.trim(), email: email.trim().toLowerCase(), password: hashed, avatar: "" });
  const user   = stmts.findById.get(result.lastInsertRowid);
  res.status(201).json({ success: true, data: { user, token: makeToken(user.id) } });
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const errors = {};
  if (!email?.trim())    errors.email    = "Email is required.";
  if (!password?.trim()) errors.password = "Password is required.";
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

  const user = stmts.findByEmail.get(email.trim().toLowerCase());
  if (!user) return res.status(401).json({ success: false, errors: { email: "No account found with this email." } });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ success: false, errors: { password: "Incorrect password." } });

  const safeUser = stmts.findById.get(user.id);
  res.json({ success: true, data: { user: safeUser, token: makeToken(user.id) } });
});

// ── POST /api/auth/google ─────────────────────────────────────────────────────
router.post("/google", async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ success: false, error: "Google credential required." });

  try {
    // Verify the Google ID token
    const ticket  = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_ID });
    const payload = ticket.getPayload();
    const { name, email, picture, sub: googleId } = payload;

    let user = stmts.findByEmail.get(email.toLowerCase());

    if (!user) {
      // Auto-register new Google user (no password needed)
      const result = stmts.insert.run({
        name:     name,
        email:    email.toLowerCase(),
        password: await bcrypt.hash(googleId, 10), // use googleId as password hash placeholder
        avatar:   picture || "",
      });
      user = stmts.findById.get(result.lastInsertRowid);
    } else {
      // Update avatar/name if changed
      stmts.updateAvatar.run({ id: user.id, avatar: picture || "", name });
      user = stmts.findById.get(user.id);
    }

    res.json({ success: true, data: { user, token: makeToken(user.id) } });
  } catch (err) {
    console.error("Google auth error:", err.message);
    res.status(401).json({ success: false, error: "Google sign-in failed. " + err.message });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get("/me", (req, res) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ success: false, error: "No token provided." });
  try {
    const { userId } = jwt.verify(token, JWT_SECRET);
    const user = stmts.findById.get(userId);
    if (!user) return res.status(401).json({ success: false, error: "User not found." });
    res.json({ success: true, data: { user } });
  } catch {
    res.status(401).json({ success: false, error: "Invalid or expired token." });
  }
});

module.exports = { router, JWT_SECRET };

const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "musicplayer_secret_key_2024";

module.exports = function authMiddleware(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token)
    return res.status(401).json({ success: false, error: "Authentication required." });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ success: false, error: "Invalid or expired token." });
  }
};

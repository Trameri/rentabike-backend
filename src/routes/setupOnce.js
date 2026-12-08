import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
const router = express.Router();
const TOKEN_HASH = "$2a$10$saEeCcDzVbBNYgHc.S4u9uOeTkRI5BSN8mEBu32dSPk41YSFn069m";
let used = false;
router.post("/", async (req, res) => {
  if (used) return res.status(410).json({ error: "setup gia usato" });
  const token = req.headers["x-setup-token"];
  if (!token || !(await bcrypt.compare(token, TOKEN_HASH))) return res.status(403).json({ error: "forbidden" });
  const password = req.body && req.body.password;
  if (!password || password.length < 8) return res.status(400).json({ error: "password min 8" });
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.findOneAndUpdate({ username: "sviluppatore" }, { username: "sviluppatore", passwordHash, role: "sviluppatore", location: null }, { upsert: true, new: true, setDefaultsOnInsert: true });
    used = true;
    res.json({ ok: true, username: user.username, role: user.role });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
export default router;

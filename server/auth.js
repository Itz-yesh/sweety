import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { pool } from "./db.js";

const digest = (token) => createHash("sha256").update(token).digest("hex");
const cookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
async function signIn(res, user) {
  const token = randomBytes(32).toString("hex");
  await pool.query(
    "INSERT INTO sessions VALUES ($1,$2,now()+interval '7 days')",
    [digest(token), user.id],
  );
  res
    .cookie("sweety", token, { ...cookie, maxAge: 7 * 86400000 })
    .json({ name: user.name, email: user.email });
}
export function auth(api) {
  for (const route of ["register", "login"]) {
    api.post("/" + route, async (req, res) => {
      const { name, password, email } = req.body ?? {};
      if (
        typeof email !== "string" ||
        email.length > 254 ||
        !/^\S+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        email.split("@").length !== 2
      )
        return res.status(400).json({ error: "Enter a valid email address." });
      const address = email.trim().toLowerCase();
      if (
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
      )
        return res
          .status(400)
          .json({
            error:
              "Use at least 8 characters and at most 72 bytes for your password.",
          });
      if (route === "register") {
        if (typeof name !== "string" || !name.trim() || name.trim().length > 80)
          return res
            .status(400)
            .json({ error: "Enter a name of up to 80 characters." });
        const result = await pool.query(
          "INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id,name,email",
          [name.trim(), address, await bcrypt.hash(password, 12)],
        );
        if (!result.rowCount)
          return res
            .status(409)
            .json({ error: "This email is already registered." });
        return signIn(res, result.rows[0]);
      }
      const {
        rows: [user],
      } = await pool.query("SELECT * FROM users WHERE email=$1", [address]);
      if (!user || !(await bcrypt.compare(password, user.password_hash)))
        return res.status(401).json({ error: "Incorrect email or password." });
      return signIn(res, user);
    });
  }
  api.post("/logout", async (req, res) => {
    await pool.query(
      "DELETE FROM sessions WHERE token_hash=$1 OR expires_at<=now()",
      [digest(req.cookies.sweety || "")],
    );
    res.clearCookie("sweety", cookie).sendStatus(204);
  });
  api.use(async (req, res, next) => {
    const {
      rows: [user],
    } = await pool.query(
      "SELECT id,name,email FROM sessions JOIN users ON users.id=sessions.user_id WHERE token_hash=$1 AND expires_at>now()",
      [digest(req.cookies.sweety || "")],
    );
    if (!user) return res.status(401).json({ error: "Please sign in again." });
    req.user = user;
    next();
  });
  api.get("/me", (req, res) =>
    res.json({ name: req.user.name, email: req.user.email }),
  );
}

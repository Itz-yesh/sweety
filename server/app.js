import express from "express";
import cookieParser from "cookie-parser";
import { auth } from "./auth.js";
import { readings } from "./readings.js";

export const app = express();
const api = express.Router();
app.disable("x-powered-by");
app.use("/api", api);
api.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.headers["sec-fetch-site"] === "cross-site")
    return res.sendStatus(403);
  if (["POST", "PUT"].includes(req.method) && !req.is("application/json"))
    return res.status(415).json({ error: "Expected JSON." });
  next();
});
api.use(cookieParser(), express.json({ limit: "8kb" }));
auth(api);
api.use(readings);
api.use((err, req, res, next) => {
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: "Invalid request body." });
  console.error(err.code || err.name);
  res
    .status(500)
    .json({ error: "Unable to complete the request. Please try again." });
});
app.use(express.static("dist"));

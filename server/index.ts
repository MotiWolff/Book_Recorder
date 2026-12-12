import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import express from "express";
import cookieParser from "cookie-parser";
import { migrate } from "./db.ts";
import { api } from "./routes.ts";
import { authRequired, isAuthenticated, login, logout, requireAuth } from "./auth.ts";

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// For the uptime monitor that keeps the free Render service awake. It doesn't
// touch the database, so the database can still sleep and stay free.
app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ ok: true });
});

app.get("/api/auth/me", (req, res) => {
  res.json({ authenticated: isAuthenticated(req), authRequired });
});
app.post("/api/auth/login", login);
app.post("/api/auth/logout", logout);
app.use("/api", requireAuth, api);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// In production the built React app is served from dist/client.
const clientDir = path.resolve(process.cwd(), "dist/client");
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir, { index: false, maxAge: "1h" }));
  app.get("/{*path}", (_req, res) => res.sendFile(path.join(clientDir, "index.html")));
}

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

const port = Number(process.env.PORT) || 3001;
await migrate();
app.listen(port, () => console.log(`Book Recorder API listening on http://localhost:${port}`));

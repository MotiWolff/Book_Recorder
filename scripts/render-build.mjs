// Render's build command for this service is plain "npm install", so build the
// app right after installing when running on Render (Render sets RENDER=true).
import { execSync } from "node:child_process";

if (process.env.RENDER) {
  execSync("npm run build", { stdio: "inherit" });
}

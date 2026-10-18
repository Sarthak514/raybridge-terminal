import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 8080),
  host: process.env.HOST || "127.0.0.1",
  corsOrigin: process.env.CORS_ORIGIN || "*",
  serveStatic: process.env.SERVE_STATIC !== "false",
  frontendPath: path.resolve(__dirname, "../../../frontend"),
  apiVersion: "v2",
};

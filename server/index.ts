import "dotenv/config";
import { createApp } from "./app.js";
import http from "node:http";
if (process.env.HTTPS_PROXY || process.env.https_proxy) {
  http.setGlobalProxyFromEnv?.();
}
const app = createApp(!!process.env.GEMINI_API_KEY?.trim());
app.listen(Number(process.env.PORT) || 3001, "0.0.0.0", () =>
  console.log("AlgoLens listening on", process.env.PORT || 3001),
);

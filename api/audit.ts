import { createApp } from "../server/app.js";

export default createApp(Boolean(process.env.GEMINI_API_KEY?.trim()));

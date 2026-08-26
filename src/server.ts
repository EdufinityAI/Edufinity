import { getConfig } from "./config.js";
import { createLlmClient } from "./llm/index.js";
import { createApp } from "./app.js";

const config = getConfig();
const app = createApp(config, undefined, createLlmClient(config));

await app.listen({ port: config.PORT, host: "0.0.0.0" });

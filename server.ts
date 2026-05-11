import "./lib/loadDotenv";
import { createServer } from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { handleVoiceConnection } from "./lib/voice/handler";

const port = parseInt(process.env.PORT ?? "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

await app.prepare();

const httpServer = createServer((req, res) => {
  handle(req, res);
});

const wss = new WebSocketServer({ noServer: true });

// Next's dev-mode HMR uses its own WebSocket at /_next/webpack-hmr. Forward
// every non-voice upgrade to Next's upgrade handler so HMR keeps working.
const nextUpgrade = app.getUpgradeHandler();
httpServer.on("upgrade", (req, socket, head) => {
  if (req.url === "/api/voice") {
    wss.handleUpgrade(req, socket, head, (ws) => handleVoiceConnection(ws));
  } else {
    nextUpgrade(req, socket, head);
  }
});

httpServer.listen(port, () => {
  console.log(`> BrewFlow ready at http://localhost:${port}`);
});

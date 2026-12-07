
import express from "express";
import cors from "cors";
import { createServer } from "node:http";

import { createSocketServer } from "./socket";
import { registerRoomHandlers } from "./handlers/roomHandlers";
import { registerGameHandlers } from "./handlers/gameHandlers";

const app = express();
const httpServer = createServer(app);

const PORT = Number(process.env.PORT) || 4000;
const allowedOrigin = process.env.CLIENT_ORIGIN || "*";

app.use(cors({ origin: allowedOrigin }));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Gamebase multiplayer server is running.",
  });
});

const io = createSocketServer(httpServer);

io.on("connection", (socket) => {
  console.log(`Player connected: ${socket.id}`);

  registerRoomHandlers(io, socket);
  registerGameHandlers(io, socket);
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Gamebase server running on port ${PORT}`);
});

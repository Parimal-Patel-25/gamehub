
import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";

const allowedOrigin = process.env.CLIENT_ORIGIN || "*";

export function createSocketServer(httpServer: HttpServer): Server {
  return new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ["GET", "POST"],
    },
    pingInterval: 25_000,
    pingTimeout: 120_000,
  });
}

import type { Server, Socket } from "socket.io";
import type { Room } from "../types";

export type GameModule = {
  id: string;

  prepare?: (io: Server, room: Room) => Promise<void>;

  start: (io: Server, room: Room) => void;

  registerHandlers: (io: Server, socket: Socket) => void;

  sendPrivateInfo: (
    io: Server,
    room: Room,
    playerId: string
  ) => void;

  sendGameState?: (
    io: Server,
    room: Room,
    playerId: string
  ) => void;

  canRestart?: (room: Room) => boolean;

  restart?: (io: Server, room: Room) => void;

  reset?: (room: Room) => void;
};

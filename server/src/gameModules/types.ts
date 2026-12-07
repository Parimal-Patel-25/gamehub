
import type { Server, Socket } from "socket.io";
import type { Room } from "../types";

export type GameModule = {
  id: string;

  start: (io: Server, room: Room) => void;

  registerHandlers: (io: Server, socket: Socket) => void;

  sendPrivateInfo: (
    io: Server,
    room: Room,
    playerId: string
  ) => void;
};

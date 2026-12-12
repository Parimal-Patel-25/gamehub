import type { Server } from "socket.io";
import type { Room } from "./types";

export const rooms = new Map<string, Room>();

export const disconnectTimers = new Map<string, NodeJS.Timeout>();

// Rooms in this set are currently preparing to start a game.
// Shared by roomHandlers and gameHandlers.
export const startingRooms = new Set<string>();

export const RECONNECT_WINDOW = 300_000;

function generateRoomCode(): string {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  return Array.from(
    { length: 6 },
    () => characters[Math.floor(Math.random() * characters.length)]
  ).join("");
}

export function createUniqueRoomCode(): string {
  let code = generateRoomCode();

  while (rooms.has(code)) {
    code = generateRoomCode();
  }

  return code;
}

export function broadcastRoom(io: Server, room: Room): void {
  io.to(room.code).emit("room-updated", room);
}

export function removePlayer(
  io: Server,
  room: Room,
  playerId: string
): void {
  const disconnectTimer = disconnectTimers.get(playerId);

  if (disconnectTimer) {
    clearTimeout(disconnectTimer);
    disconnectTimers.delete(playerId);
  }

  room.players = room.players.filter((player) => player.id !== playerId);

  if (room.players.length === 0) {
    rooms.delete(room.code);
    startingRooms.delete(room.code);
    console.log(`Room closed: ${room.code}`);
    return;
  }

  if (room.hostId === playerId) {
    const nextHost =
      room.players.find((player) => player.isConnected) || room.players[0];

    room.hostId = nextHost.id;

    room.players.forEach((player) => {
      player.isHost = player.id === room.hostId;
    });

    console.log(`New host for room ${room.code}: ${nextHost.nickname}`);
  }

  broadcastRoom(io, room);
}

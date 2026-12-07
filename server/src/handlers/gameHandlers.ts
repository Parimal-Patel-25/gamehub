
import type { Server, Socket } from "socket.io";

import { games } from "../games";
import { rooms, broadcastRoom } from "../rooms";
import { gameModules } from "../gameModules";

import type {
  ReadyPayload,
  SelectGamePayload,
  SelectGameResponse,
  StartGameResponse,
} from "../types";

export function registerGameHandlers(io: Server, socket: Socket): void {
  // Register game-specific events from every available game module.
  for (const gameModule of Object.values(gameModules)) {
    gameModule.registerHandlers(io, socket);
  }

  socket.on("set-ready", (payload: ReadyPayload) => {
    const roomCode = socket.data.roomCode as string | undefined;
    const playerId = socket.data.playerId as string | undefined;

    if (!roomCode || !playerId) return;

    const room = rooms.get(roomCode);
    if (!room || room.hasStarted) return;

    const player = room.players.find((item) => item.id === playerId);
    if (!player || !player.isConnected) return;

    player.isReady = Boolean(payload.isReady);

    broadcastRoom(io, room);
  });

  socket.on(
    "select-game",
    (
      payload: SelectGamePayload,
      callback?: (response: SelectGameResponse) => void
    ) => {
      const roomCode = socket.data.roomCode as string | undefined;
      const playerId = socket.data.playerId as string | undefined;

      if (!roomCode || !playerId) {
        callback?.({
          success: false,
          error: "You are not connected to a room.",
        });
        return;
      }

      const room = rooms.get(roomCode);

      if (!room) {
        callback?.({ success: false, error: "Room not found." });
        return;
      }

      if (room.hostId !== playerId) {
        callback?.({
          success: false,
          error: "Only the host can select a game.",
        });
        return;
      }

      if (room.hasStarted) {
        callback?.({
          success: false,
          error: "The game has already started.",
        });
        return;
      }

      const gameId = payload.gameId?.trim();
      const game = games[gameId];

      if (!game) {
        callback?.({
          success: false,
          error: "Please select a valid game.",
        });
        return;
      }

      if (
        room.playerLimit < game.minPlayers ||
        room.playerLimit > game.maxPlayers
      ) {
        callback?.({
          success: false,
          error: `${game.name} requires a room limit between ${game.minPlayers} and ${game.maxPlayers} players.`,
        });
        return;
      }

      room.selectedGameId = game.id;

      console.log(`${game.name} selected for room ${room.code}`);

      callback?.({ success: true, room });
      broadcastRoom(io, room);
    }
  );

  socket.on(
    "start-game",
    (callback: (response: StartGameResponse) => void) => {
      const roomCode = socket.data.roomCode as string | undefined;
      const playerId = socket.data.playerId as string | undefined;

      if (!roomCode || !playerId) {
        callback({
          success: false,
          error: "You are not connected to a room.",
        });
        return;
      }

      const room = rooms.get(roomCode);

      if (!room) {
        callback({ success: false, error: "Room not found." });
        return;
      }

      if (room.hostId !== playerId) {
        callback({
          success: false,
          error: "Only the host can start the game.",
        });
        return;
      }

      if (room.hasStarted) {
        callback({
          success: false,
          error: "The game has already started.",
        });
        return;
      }

      if (!room.selectedGameId) {
        callback({
          success: false,
          error: "The host must select a game first.",
        });
        return;
      }

      const game = games[room.selectedGameId];

      if (!game) {
        callback({
          success: false,
          error: "The selected game is not available.",
        });
        return;
      }

      const gameModule = gameModules[game.id];

      if (!gameModule) {
        callback({
          success: false,
          error: `${game.name} is not ready yet.`,
        });
        return;
      }

      if (room.players.length < game.minPlayers) {
        callback({
          success: false,
          error: `${game.name} requires at least ${game.minPlayers} players.`,
        });
        return;
      }

      if (room.players.length > game.maxPlayers) {
        callback({
          success: false,
          error: `${game.name} supports a maximum of ${game.maxPlayers} players.`,
        });
        return;
      }

      const everyoneReady = room.players.every(
        (player) => player.isReady && player.isConnected
      );

      if (!everyoneReady) {
        callback({
          success: false,
          error: "Everyone must be connected and ready before starting.",
        });
        return;
      }

      room.hasStarted = true;

      gameModule.start(io, room);

      console.log(`${game.name} started in room ${room.code}`);

      callback({ success: true, room });
      broadcastRoom(io, room);
    }
  );

  // Allow players to recover their private game information after reconnecting.
  socket.on("request-game-private-info", () => {
    const roomCode = socket.data.roomCode as string | undefined;
    const playerId = socket.data.playerId as string | undefined;

    if (!roomCode || !playerId) return;

    const room = rooms.get(roomCode);

    if (!room || !room.hasStarted || !room.selectedGameId) return;

    const player = room.players.find((item) => item.id === playerId);

    if (!player) return;

    const gameModule = gameModules[room.selectedGameId];

    if (!gameModule) return;

    gameModule.sendPrivateInfo(io, room, playerId);
  });
}

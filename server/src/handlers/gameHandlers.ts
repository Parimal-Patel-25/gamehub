
import type { Server, Socket } from "socket.io";

import { games } from "../games";
import { rooms, broadcastRoom, startingRooms } from "../rooms";
import { gameModules } from "../gameModules";

import type {
  ReadyPayload,
  SelectGamePayload,
  SelectGameResponse,
  StartGameResponse,
  Room,
} from "../types";

type GameFlowResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

export function registerGameHandlers(io: Server, socket: Socket): void {
  // Register game-specific events from every available game module.
  for (const gameModule of Object.values(gameModules)) {
    gameModule.registerHandlers(io, socket);
  }

  socket.on("set-ready", (payload: ReadyPayload) => {
    const roomCode = socket.data.roomCode as string | undefined;
    const playerId = socket.data.playerId as string | undefined;

    if (!roomCode || !playerId) return;
    if (startingRooms.has(roomCode)) return;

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

      if (startingRooms.has(roomCode)) {
        callback?.({
          success: false,
          error: "The game is currently preparing.",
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
    async (callback: (response: StartGameResponse) => void) => {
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

      if (startingRooms.has(roomCode)) {
        callback({
          success: false,
          error: "The game is already preparing.",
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

      startingRooms.add(roomCode);

      let failure: string | null = null;

      try {
        // Prepare the game before officially starting it.
        if (gameModule.prepare) {
          await gameModule.prepare(io, room);
        }

        // Make sure the original room still exists.
        if (rooms.get(roomCode) !== room) {
          failure = "The room is no longer available.";
        } else if (room.hostId !== playerId) {
          failure = "Only the host can start the game.";
        } else if (room.hasStarted) {
          failure = "The game has already started.";
        } else if (room.selectedGameId !== game.id) {
          failure = "The selected game has changed. Please try again.";
        } else if (room.players.length < game.minPlayers) {
          failure = `${game.name} requires at least ${game.minPlayers} players.`;
        } else if (room.players.length > game.maxPlayers) {
          failure = `${game.name} supports a maximum of ${game.maxPlayers} players.`;
        } else if (
          !room.players.every(
            (player) => player.isReady && player.isConnected
          )
        ) {
          failure = "Everyone must be connected and ready before starting.";
        }

        if (!failure) {
          room.hasStarted = true;
          gameModule.start(io, room);
        }
      } catch (error) {
        room.hasStarted = false;

        failure =
          error instanceof Error
            ? error.message
            : "Something went wrong while preparing the game.";
      } finally {
        startingRooms.delete(roomCode);
      }

      if (failure) {
        callback({ success: false, error: failure });
        return;
      }

      console.log(`${game.name} started in room ${room.code}`);

      callback({ success: true, room });
      broadcastRoom(io, room);
    }
  );

  // Allow players to recover their current game state after reconnecting.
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

    if (gameModule.sendGameState) {
      gameModule.sendGameState(io, room, playerId);
    } else {
      gameModule.sendPrivateInfo(io, room, playerId);
    }
  });

  // Let the host start a fresh round after the current game finishes.
  socket.on(
    "restart-game",
    (callback?: (response: GameFlowResponse) => void) => {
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
          error: "Only the host can restart the game.",
        });
        return;
      }

      if (!room.hasStarted || !room.selectedGameId) {
        callback?.({
          success: false,
          error: "There is no finished game to restart.",
        });
        return;
      }

      const gameModule = gameModules[room.selectedGameId];

      if (
        !gameModule ||
        !gameModule.canRestart?.(room) ||
        !gameModule.restart
      ) {
        callback?.({
          success: false,
          error: "This game cannot be restarted right now.",
        });
        return;
      }

      gameModule.restart(io, room);

      console.log(`Game restarted in room ${room.code}`);

      callback?.({ success: true, room });
      broadcastRoom(io, room);
    }
  );

  // Return everyone to the lobby so the host can choose another game.
  socket.on(
    "return-to-lobby",
    (callback?: (response: GameFlowResponse) => void) => {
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
          error: "Only the host can return to the lobby.",
        });
        return;
      }

      if (!room.hasStarted || !room.selectedGameId) {
        callback?.({
          success: false,
          error: "There is no finished game to leave.",
        });
        return;
      }

      const gameModule = gameModules[room.selectedGameId];

      if (!gameModule?.canRestart?.(room) || !gameModule.reset) {
        callback?.({
          success: false,
          error: "The game must be finished before returning to the lobby.",
        });
        return;
      }

      gameModule.reset(room);

      room.hasStarted = false;
      room.selectedGameId = null;

      for (const player of room.players) {
        player.isReady = false;
      }

      console.log(`Room ${room.code} returned to the lobby`);

      callback?.({ success: true, room });
      broadcastRoom(io, room);
    }
  );
}

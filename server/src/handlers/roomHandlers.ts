
import { randomUUID } from "node:crypto";
import type { Server, Socket } from "socket.io";

import {
  rooms,
  disconnectTimers,
  RECONNECT_WINDOW,
  createUniqueRoomCode,
  broadcastRoom,
  removePlayer,
  startingRooms,
} from "../rooms";

import type {
  Player,
  CreateRoomPayload,
  JoinRoomPayload,
  ReconnectPayload,
  RoomResponse,
  GetRoomResponse,
  LeaveRoomResponse,
  UpdateTriviaSettingsPayload,
} from "../types";

const TRIVIA_CATEGORY_IDS = new Set([
  9, 10, 11, 12, 14, 15, 16, 17, 18, 19,
  20, 21, 22, 23, 25, 27, 28, 29, 31,
]);

const TRIVIA_DIFFICULTIES = new Set([
  "easy",
  "medium",
  "hard",
  "random",
]);

export function registerRoomHandlers(io: Server, socket: Socket): void {
  socket.on(
    "create-room",
    (
      payload: CreateRoomPayload,
      callback: (response: RoomResponse) => void
    ) => {
      const nickname = payload.nickname?.trim();
      const playerLimit = Number(payload.playerLimit);

      if (!nickname || nickname.length > 20) {
        callback({ success: false, error: "Please enter a valid nickname." });
        return;
      }

      if (!Number.isInteger(playerLimit) || playerLimit < 3 || playerLimit > 8) {
        callback({
          success: false,
          error: "Player limit must be between 3 and 8.",
        });
        return;
      }

      const playerId = randomUUID();
      const code = createUniqueRoomCode();

      const host: Player = {
        id: playerId,
        nickname,
        isHost: true,
        isReady: true,
        isConnected: true,
        socketId: socket.id,
      };

      const room = {
        code,
        hostId: playerId,
        players: [host],
        playerLimit,
        isPrivate: true,
        createdAt: Date.now(),
        hasStarted: false,
        selectedGameId: null,
        triviaBlitzSettings: {
          categoryMode: "random" as const,
          categoryId: null,
          difficulty: "random" as const,
        },
      };

      rooms.set(code, room);

      socket.join(code);
      socket.join(playerId);

      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      console.log(`Room created: ${code}`);

      callback({ success: true, room, playerId });
      broadcastRoom(io, room);
    }
  );

  socket.on(
    "update-trivia-settings",
    (
      payload: UpdateTriviaSettingsPayload,
      callback: (response: { success: boolean; error?: string }) => void
    ) => {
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
          error: "Only the host can change Trivia Blitz settings.",
        });
        return;
      }

      if (startingRooms.has(roomCode)) {
        callback({
          success: false,
          error: "Trivia Blitz is currently preparing to start.",
        });
        return;
      }

      if (room.hasStarted) {
        callback({
          success: false,
          error: "Trivia Blitz settings are locked after the game starts.",
        });
        return;
      }

      if (room.selectedGameId !== "trivia-blitz") {
        callback({
          success: false,
          error: "Select Trivia Blitz before changing its settings.",
        });
        return;
      }

      const { categoryMode, categoryId, difficulty } = payload;

      if (categoryMode !== "random" && categoryMode !== "selected") {
        callback({
          success: false,
          error: "Invalid trivia category mode.",
        });
        return;
      }

      if (
        categoryMode === "selected" &&
        (typeof categoryId !== "number" ||
          !TRIVIA_CATEGORY_IDS.has(categoryId))
      ) {
        callback({
          success: false,
          error: "Please select a valid trivia category.",
        });
        return;
      }

      if (categoryMode === "random" && categoryId !== null) {
        callback({
          success: false,
          error: "Random category mode cannot have a selected category.",
        });
        return;
      }

      if (!TRIVIA_DIFFICULTIES.has(difficulty)) {
        callback({
          success: false,
          error: "Please select a valid trivia difficulty.",
        });
        return;
      }

      room.triviaBlitzSettings = {
        categoryMode,
        categoryId: categoryMode === "selected" ? categoryId : null,
        difficulty,
      };

      broadcastRoom(io, room);

      callback({ success: true });
    }
  );

  socket.on(
    "join-room",
    (
      payload: JoinRoomPayload,
      callback: (response: RoomResponse) => void
    ) => {
      const code = payload.code?.trim().toUpperCase();
      const nickname = payload.nickname?.trim();

      if (!code || code.length !== 6) {
        callback({ success: false, error: "Please enter a valid room code." });
        return;
      }

      if (!nickname || nickname.length > 20) {
        callback({ success: false, error: "Please enter a valid nickname." });
        return;
      }

      const room = rooms.get(code);

      if (!room) {
        callback({ success: false, error: "Room not found." });
        return;
      }

      if (room.hasStarted) {
        callback({
          success: false,
          error: "This game has already started.",
        });
        return;
      }

      if (room.players.length >= room.playerLimit) {
        callback({ success: false, error: "This room is full." });
        return;
      }

      const playerId = randomUUID();

      const player: Player = {
        id: playerId,
        nickname,
        isHost: false,
        isReady: false,
        isConnected: true,
        socketId: socket.id,
      };

      room.players.push(player);

      socket.join(code);
      socket.join(playerId);

      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      console.log(`${nickname} joined room ${code}`);

      callback({ success: true, room, playerId });
      broadcastRoom(io, room);
    }
  );

  socket.on(
    "reconnect-room",
    (
      payload: ReconnectPayload,
      callback: (response: RoomResponse) => void
    ) => {
      const code = payload.code?.trim().toUpperCase();
      const playerId = payload.playerId?.trim();

      if (!code || !playerId) {
        callback({
          success: false,
          error: "Missing room or player information.",
        });
        return;
      }

      const room = rooms.get(code);

      if (!room) {
        callback({
          success: false,
          error: "Room not found. It may have expired.",
        });
        return;
      }

      const player = room.players.find((item) => item.id === playerId);

      if (!player) {
        callback({
          success: false,
          error: "Your player session has expired. Please join again.",
        });
        return;
      }

      const disconnectTimer = disconnectTimers.get(playerId);

      if (disconnectTimer) {
        clearTimeout(disconnectTimer);
        disconnectTimers.delete(playerId);
      }

      player.isConnected = true;
      player.socketId = socket.id;

      socket.join(code);
      socket.join(playerId);

      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      console.log(`${player.nickname} reconnected to room ${code}`);

      callback({ success: true, room, playerId });
      broadcastRoom(io, room);
    }
  );

  socket.on(
    "get-room",
    (
      payload: { code: string },
      callback: (response: GetRoomResponse) => void
    ) => {
      const code = payload.code?.trim().toUpperCase();
      const roomCode = socket.data.roomCode as string | undefined;

      if (!code || code !== roomCode) {
        callback({
          success: false,
          error: "You are not connected to this room.",
        });
        return;
      }

      const room = rooms.get(code);

      if (!room) {
        callback({ success: false, error: "Room not found." });
        return;
      }

      callback({ success: true, room });
    }
  );

  socket.on(
    "leave-room",
    (callback?: (response: LeaveRoomResponse) => void) => {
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

      socket.leave(roomCode);
      socket.leave(playerId);

      delete socket.data.roomCode;
      delete socket.data.playerId;

      const player = room.players.find((item) => item.id === playerId);

      removePlayer(io, room, playerId);

      console.log(`${player?.nickname || "Player"} left room ${roomCode}`);

      callback?.({ success: true });
    }
  );

  socket.on("disconnect", () => {
    const roomCode = socket.data.roomCode as string | undefined;
    const playerId = socket.data.playerId as string | undefined;

    console.log(`Player disconnected: ${socket.id}`);

    if (!roomCode || !playerId) return;

    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.players.find((item) => item.id === playerId);
    if (!player) return;

    // Ignore disconnects from sockets that are no longer active for this player.
    if (player.socketId !== socket.id) return;

    player.isConnected = false;

    const existingTimer = disconnectTimers.get(playerId);

    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      const currentRoom = rooms.get(roomCode);
      if (!currentRoom) return;

      const currentPlayer = currentRoom.players.find(
        (item) => item.id === playerId
      );

      if (!currentPlayer || currentPlayer.isConnected) return;

      console.log(`${currentPlayer.nickname} timed out of room ${roomCode}`);

      removePlayer(io, currentRoom, playerId);
    }, RECONNECT_WINDOW);

    disconnectTimers.set(playerId, timer);

    broadcastRoom(io, room);
  });
}


import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Server, Socket } from "socket.io";

const app = express();
const httpServer = createServer(app);

const PORT = Number(process.env.PORT) || 4000;
const RECONNECT_WINDOW = 30_000;

const allowedOrigin = process.env.CLIENT_ORIGIN || "*";

app.use(cors({ origin: allowedOrigin }));
app.use(express.json());

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigin,
    methods: ["GET", "POST"],
  },
});

type Player = {
  id: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
};

type GameInfo = {
  id: string;
  name: string;
  minPlayers: number;
  maxPlayers: number;
};

const games: Record<string, GameInfo> = {
  impostor: {
    id: "impostor",
    name: "Impostor",
    minPlayers: 3,
    maxPlayers: 8,
  },
  "trivia-blitz": {
    id: "trivia-blitz",
    name: "Trivia Blitz",
    minPlayers: 2,
    maxPlayers: 8,
  },
  "word-trap": {
    id: "word-trap",
    name: "Word Trap",
    minPlayers: 3,
    maxPlayers: 8,
  },
};

type Room = {
  code: string;
  hostId: string;
  players: Player[];
  playerLimit: number;
  isPrivate: boolean;
  createdAt: number;
  hasStarted: boolean;
  selectedGameId: string | null;
};

type CreateRoomPayload = {
  nickname: string;
  playerLimit: number;
};

type JoinRoomPayload = {
  code: string;
  nickname: string;
};

type ReconnectPayload = {
  code: string;
  playerId: string;
};

type ReadyPayload = {
  isReady: boolean;
};

type SelectGamePayload = {
  gameId: string;
};

type RoomResponse =
  | { success: true; room: Room; playerId: string }
  | { success: false; error: string };

type GetRoomResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

type StartGameResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

type SelectGameResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

type LeaveRoomResponse =
  | { success: true }
  | { success: false; error: string };

const rooms = new Map<string, Room>();
const disconnectTimers = new Map<string, NodeJS.Timeout>();

function generateRoomCode(): string {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  return Array.from(
    { length: 6 },
    () => characters[Math.floor(Math.random() * characters.length)]
  ).join("");
}

function createUniqueRoomCode(): string {
  let code = generateRoomCode();

  while (rooms.has(code)) {
    code = generateRoomCode();
  }

  return code;
}

function broadcastRoom(room: Room): void {
  io.to(room.code).emit("room-updated", room);
}

function removePlayer(room: Room, playerId: string): void {
  const disconnectTimer = disconnectTimers.get(playerId);

  if (disconnectTimer) {
    clearTimeout(disconnectTimer);
    disconnectTimers.delete(playerId);
  }

  room.players = room.players.filter((player) => player.id !== playerId);

  if (room.players.length === 0) {
    rooms.delete(room.code);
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

  broadcastRoom(room);
}

app.get("/", (_req, res) => {
  res.json({
    message: "Gamebase multiplayer server is running.",
  });
});

io.on("connection", (socket: Socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on(
    "create-room",
    (payload: CreateRoomPayload, callback: (response: RoomResponse) => void) => {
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
      };

      const room: Room = {
        code,
        hostId: playerId,
        players: [host],
        playerLimit,
        isPrivate: true,
        createdAt: Date.now(),
        hasStarted: false,
        selectedGameId: null,
      };

      rooms.set(code, room);

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      console.log(`Room created: ${code}`);

      callback({ success: true, room, playerId });
      broadcastRoom(room);
    }
  );

  socket.on(
    "join-room",
    (payload: JoinRoomPayload, callback: (response: RoomResponse) => void) => {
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
      };

      room.players.push(player);

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      console.log(`${nickname} joined room ${code}`);

      callback({ success: true, room, playerId });
      broadcastRoom(room);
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

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      console.log(`${player.nickname} reconnected to room ${code}`);

      callback({ success: true, room, playerId });
      broadcastRoom(room);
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
        callback({
          success: false,
          error: "Room not found.",
        });
        return;
      }

      callback({ success: true, room });
    }
  );

  socket.on("set-ready", (payload: ReadyPayload) => {
    const roomCode = socket.data.roomCode as string | undefined;
    const playerId = socket.data.playerId as string | undefined;

    if (!roomCode || !playerId) return;

    const room = rooms.get(roomCode);
    if (!room || room.hasStarted) return;

    const player = room.players.find((item) => item.id === playerId);
    if (!player || !player.isConnected) return;

    player.isReady = Boolean(payload.isReady);

    broadcastRoom(room);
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
        callback?.({
          success: false,
          error: "Room not found.",
        });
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
      broadcastRoom(room);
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
        callback({
          success: false,
          error: "Room not found.",
        });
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

      console.log(`${game.name} started in room ${room.code}`);

      callback({ success: true, room });
      broadcastRoom(room);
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
        callback?.({
          success: false,
          error: "Room not found.",
        });
        return;
      }

      socket.leave(roomCode);

      delete socket.data.roomCode;
      delete socket.data.playerId;

      const player = room.players.find((item) => item.id === playerId);

      removePlayer(room, playerId);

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

      removePlayer(currentRoom, playerId);
    }, RECONNECT_WINDOW);

    disconnectTimers.set(playerId, timer);

    broadcastRoom(room);
  });
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Gamebase server running on port ${PORT}`);
});

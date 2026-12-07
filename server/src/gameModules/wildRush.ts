
import type { Server, Socket } from "socket.io";
import type { Room } from "../types";
import { rooms } from "../rooms";
import type { GameModule } from "./types";

import {
  startWildRushGame,
  getWildRushPrivateInfo,
  getWildRushPublicState,
  playWildRushCard,
  drawWildRushCard,
  respondWildRushAction,
  resetWildRushGame,
  wildRushGames,
  type CardColor,
} from "../wildRush";

function broadcastWildRushGame(
  io: Server,
  roomCode: string,
  room: Room
): void {
  const publicState = getWildRushPublicState(roomCode);

  if (!publicState) return;

  io.to(roomCode).emit("wild-rush-game-update", publicState);

  for (const player of room.players) {
    const privateInfo = getWildRushPrivateInfo(
      roomCode,
      player.id
    );

    if (privateInfo) {
      io.to(player.id).emit(
        "wild-rush-private-info",
        privateInfo
      );
    }

    io.to(player.id).emit("wild-rush-player-state", {
      isYourTurn:
        publicState.currentPlayerId === player.id,
      isPendingTarget:
        publicState.pendingTargetId === player.id,
    });
  }
}

function sendActionResult(
  io: Server,
  roomCode: string,
  room: Room,
  result: {
    success: boolean;
    error?: string;
  },
  callback?: (response: {
    success: boolean;
    error?: string;
  }) => void
): void {
  if (!result.success) {
    callback?.({
      success: false,
      error: result.error ?? "The action could not be completed.",
    });
    return;
  }

  broadcastWildRushGame(io, roomCode, room);
  callback?.({ success: true });
}

const wildRushModule: GameModule = {
  id: "wild-rush",

  start(io, room) {
    const game = startWildRushGame(room);

    broadcastWildRushGame(io, room.code, room);

    console.log(`Wild Rush game started in room ${room.code}`);

    return game;
  },

  canRestart(room) {
    return wildRushGames.get(room.code)?.status === "finished";
  },

  restart(io, room) {
    this.start(io, room);
  },

  reset(room) {
    resetWildRushGame(room.code);
  },

  registerHandlers(io, socket) {
    socket.on(
      "wild-rush-play-card",
      (
        payload: {
          cardId?: string;
          chosenColor?: CardColor;
          targetPlayerId?: string;
        },
        callback?: (response: {
          success: boolean;
          error?: string;
        }) => void
      ) => {
        const roomCode = socket.data.roomCode;
        const playerId = socket.data.playerId;

        if (!roomCode || !playerId) {
          callback?.({
            success: false,
            error: "You are not in a room.",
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

        const result = playWildRushCard(
          roomCode,
          playerId,
          payload?.cardId ?? "",
          {
            chosenColor: payload?.chosenColor,
            targetPlayerId: payload?.targetPlayerId,
          }
        );

        sendActionResult(
          io,
          roomCode,
          room,
          result,
          callback
        );
      }
    );

    socket.on(
      "wild-rush-draw-card",
      (
        callback?: (response: {
          success: boolean;
          error?: string;
        }) => void
      ) => {
        const roomCode = socket.data.roomCode;
        const playerId = socket.data.playerId;

        if (!roomCode || !playerId) {
          callback?.({
            success: false,
            error: "You are not in a room.",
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

        const result = drawWildRushCard(
          roomCode,
          playerId
        );

        sendActionResult(
          io,
          roomCode,
          room,
          result,
          callback
        );
      }
    );

    socket.on(
      "wild-rush-respond-action",
      (
        payload: {
          response?: "accept" | "counter";
        },
        callback?: (response: {
          success: boolean;
          error?: string;
        }) => void
      ) => {
        const roomCode = socket.data.roomCode;
        const playerId = socket.data.playerId;

        if (!roomCode || !playerId) {
          callback?.({
            success: false,
            error: "You are not in a room.",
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

        if (
          payload?.response !== "accept" &&
          payload?.response !== "counter"
        ) {
          callback?.({
            success: false,
            error: "Invalid action response.",
          });
          return;
        }

        const result = respondWildRushAction(
          roomCode,
          playerId,
          payload.response
        );

        sendActionResult(
          io,
          roomCode,
          room,
          result,
          callback
        );
      }
    );
  },

  sendPrivateInfo(io, room, playerId) {
    const privateInfo = getWildRushPrivateInfo(
      room.code,
      playerId
    );

    if (privateInfo) {
      io.to(playerId).emit(
        "wild-rush-private-info",
        privateInfo
      );
    }
  },

  sendGameState(io, room, playerId) {
    const publicState = getWildRushPublicState(room.code);

    if (!publicState) return;

    io.to(playerId).emit(
      "wild-rush-game-update",
      publicState
    );

    this.sendPrivateInfo(io, room, playerId);

    io.to(playerId).emit("wild-rush-player-state", {
      isYourTurn:
        publicState.currentPlayerId === playerId,
      isPendingTarget:
        publicState.pendingTargetId === playerId,
    });
  },
};

export default wildRushModule;


import type { Server, Socket } from "socket.io";
import type { Room } from "../types";
import { rooms } from "../rooms";
import type { GameModule } from "./types";
import {
  startImpostorGame,
  getImpostorPrivateInfo,
  beginImpostorVoting,
  submitImpostorVote,
} from "../impostor";

const impostorModule: GameModule = {
  id: "impostor",

  start(io, room) {
    const game = startImpostorGame(room);

    for (const player of room.players) {
      const privateInfo = getImpostorPrivateInfo(room.code, player.id);

      if (privateInfo) {
        io.to(player.id).emit("impostor-private-info", privateInfo);
      }
    }

    io.to(room.code).emit("impostor-game-update", {
      phase: game.phase,
      turnOrder: game.turnOrder,
      totalPlayers: room.players.length,
    });

    console.log(`Impostor game started in room ${room.code}`);
  },

  registerHandlers(io, socket) {
    socket.on(
      "start-impostor-voting",
      (callback?: (response: {
        success: boolean;
        error?: string;
      }) => void) => {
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

        if (!room || room.hostId !== playerId) {
          callback?.({
            success: false,
            error: "Only the host can start voting.",
          });
          return;
        }

        const result = beginImpostorVoting(roomCode);

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        io.to(roomCode).emit("impostor-game-update", {
          phase: "voting",
          votesSubmitted: 0,
          totalPlayers: result.game.turnOrder.length,
        });

        callback?.({ success: true });
      }
    );

    socket.on(
      "submit-impostor-vote",
      (
        payload: { targetPlayerId: string },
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

        const result = submitImpostorVote(
          roomCode,
          playerId,
          payload?.targetPlayerId ?? ""
        );

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        const game = result.game;
        const votesSubmitted = Object.keys(game.votes).length;

        if (game.phase === "results") {
          const voteCounts: Record<string, number> = {};
          const votedPlayerIds = Object.values(game.votes) as string[];

          for (const targetPlayerId of votedPlayerIds) {
            voteCounts[targetPlayerId] =
              (voteCounts[targetPlayerId] ?? 0) + 1;
          }

          const highestVoteCount = Math.max(
            ...Object.values(voteCounts)
          );

          const tiedPlayerIds = Object.entries(voteCounts)
            .filter(([, count]) => count === highestVoteCount)
            .map(([targetPlayerId]) => targetPlayerId);

          const isTie = tiedPlayerIds.length > 1;

          io.to(roomCode).emit("impostor-game-update", {
            phase: "results",
            voteCounts,
            tiedPlayerIds: isTie ? tiedPlayerIds : [],
            eliminatedPlayerId: isTie ? null : tiedPlayerIds[0],
            impostorId: game.impostorId,
            secretWord: game.secretWord,
            winner: isTie
              ? null
              : tiedPlayerIds[0] === game.impostorId
                ? "players"
                : "impostor",
          });
        } else {
          io.to(roomCode).emit("impostor-game-update", {
            phase: "voting",
            votesSubmitted,
            totalPlayers: game.turnOrder.length,
          });
        }

        callback?.({ success: true });
      }
    );
  },

  sendPrivateInfo(io, room: Room, playerId) {
    const privateInfo = getImpostorPrivateInfo(room.code, playerId);

    if (privateInfo) {
      io.to(playerId).emit("impostor-private-info", privateInfo);
    }
  },
};

export default impostorModule;

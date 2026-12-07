
import type { Server, Socket } from "socket.io";
import type { Room } from "../types";
import { rooms } from "../rooms";
import type { GameModule } from "./types";
import {
  startImpostorGame,
  getImpostorPrivateInfo,
  beginImpostorVoting,
  submitImpostorVote,
  impostorGames,
} from "../impostor";

function getPublicGameUpdate(roomCode: string, totalPlayers: number) {
  const game = impostorGames.get(roomCode);

  if (!game) {
    return null;
  }

  if (game.phase === "clues") {
    return {
      phase: "clues" as const,
      turnOrder: game.turnOrder,
      totalPlayers,
    };
  }

  if (game.phase === "voting") {
    return {
      phase: "voting" as const,
      votesSubmitted: Object.keys(game.votes).length,
      totalPlayers: game.turnOrder.length,
    };
  }

  const voteCounts: Record<string, number> = {};

  for (const targetPlayerId of Object.values(game.votes)) {
    voteCounts[targetPlayerId] =
      (voteCounts[targetPlayerId] ?? 0) + 1;
  }

  const highestVoteCount = Math.max(...Object.values(voteCounts));

  const tiedPlayerIds = Object.entries(voteCounts)
    .filter(([, count]) => count === highestVoteCount)
    .map(([targetPlayerId]) => targetPlayerId);

  const isTie = tiedPlayerIds.length > 1;

  return {
    phase: "results" as const,
    voteCounts,
    tiedPlayerIds: isTie ? tiedPlayerIds : [],
    eliminatedPlayerId: isTie ? null : tiedPlayerIds[0],
    impostorId: game.impostorId,
    secretWord: game.secretWord,
    winner: game.winner,
  };
}

const impostorModule: GameModule = {
  id: "impostor",

  start(io, room) {
    const game = startImpostorGame(room);

    for (const player of room.players) {
      const privateInfo = getImpostorPrivateInfo(room.code, player.id);

      if (privateInfo) {
        io.to(player.id).emit("impostor-private-info", privateInfo);
      }

      io.to(player.id).emit("impostor-player-state", {
        hasVoted: false,
      });
    }

    io.to(room.code).emit("impostor-game-update", {
      phase: game.phase,
      turnOrder: game.turnOrder,
      totalPlayers: room.players.length,
    });

    console.log(`Impostor game started in room ${room.code}`);
  },

  canRestart(room) {
    return impostorGames.get(room.code)?.phase === "results";
  },

  restart(io, room) {
    this.start(io, room);
  },

  reset(room) {
    impostorGames.delete(room.code);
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

        for (const player of room.players) {
          io.to(player.id).emit("impostor-player-state", {
            hasVoted: false,
          });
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

        io.to(playerId).emit("impostor-player-state", {
          hasVoted: true,
        });

        if (game.phase === "results") {
          const update = getPublicGameUpdate(
            roomCode,
            game.turnOrder.length
          );

          if (update) {
            io.to(roomCode).emit("impostor-game-update", update);
          }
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

  sendGameState(io, room: Room, playerId) {
    const update = getPublicGameUpdate(room.code, room.players.length);
    const game = impostorGames.get(room.code);

    if (!update || !game) {
      return;
    }

    io.to(playerId).emit("impostor-game-update", update);

    this.sendPrivateInfo(io, room, playerId);

    io.to(playerId).emit("impostor-player-state", {
      hasVoted: Boolean(game.votes[playerId]),
    });
  },
};

export default impostorModule;

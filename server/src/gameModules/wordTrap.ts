
import type { Server, Socket } from "socket.io";
import type { Room } from "../types";
import { rooms } from "../rooms";
import type { GameModule } from "./types";
import {
  startWordTrapGame,
  submitWordTrapGuess,
  finishWordTrapTurn,
  advanceWordTrapTurn,
  getWordTrapPublicState,
  getWordTrapPrivateState,
  getWordTrapLeaderboard,
  resetWordTrapGame,
  wordTrapGames,
  WORD_TRAP_TURN_DURATION_MS,
  WORD_TRAP_RESULTS_PAUSE_MS,
} from "../wordTrap";

const turnTimers = new Map<
  string,
  ReturnType<typeof setTimeout>
>();

const resultsTimers = new Map<
  string,
  ReturnType<typeof setTimeout>
>();

const resultsDeadlines = new Map<string, number>();

function clearGameTimers(roomCode: string) {
  const turnTimer = turnTimers.get(roomCode);
  const resultsTimer = resultsTimers.get(roomCode);

  if (turnTimer) {
    clearTimeout(turnTimer);
    turnTimers.delete(roomCode);
  }

  if (resultsTimer) {
    clearTimeout(resultsTimer);
    resultsTimers.delete(roomCode);
  }
}

function sendPrivateState(
  io: Server,
  roomCode: string,
  playerId: string
) {
  const game = wordTrapGames.get(roomCode);

  if (!game) {
    return;
  }

  io.to(playerId).emit(
    "word-trap-player-state",
    getWordTrapPrivateState(game, playerId)
  );
}

function sendLeaderboard(
  io: Server,
  roomCode: string
) {
  const game = wordTrapGames.get(roomCode);

  if (!game || game.phase !== "leaderboard") {
    return;
  }

  io.to(roomCode).emit("word-trap-game-update", {
    phase: "leaderboard",
    leaderboard: getWordTrapLeaderboard(game),
    scores: { ...game.scores },
  });

  for (const playerId of game.playerIds) {
    sendPrivateState(io, roomCode, playerId);
  }
}

function sendPublicState(
  io: Server,
  roomCode: string
) {
  const game = wordTrapGames.get(roomCode);

  if (!game) {
    return;
  }

  if (game.phase === "leaderboard") {
    sendLeaderboard(io, roomCode);
    return;
  }

  io.to(roomCode).emit(
    "word-trap-game-update",
    getWordTrapPublicState(game)
  );

  for (const playerId of game.playerIds) {
    sendPrivateState(io, roomCode, playerId);
  }
}

function scheduleTurnDeadline(
  io: Server,
  roomCode: string,
  deadline: number
) {
  const existingTimer = turnTimers.get(roomCode);

  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  const delay = Math.max(0, deadline - Date.now());

  const timer = setTimeout(() => {
    turnTimers.delete(roomCode);

    const result = finishWordTrapTurn(roomCode);

    if (!result.success) {
      return;
    }

    sendPublicState(io, roomCode);
    scheduleNextTurn(io, roomCode);
  }, delay);

  turnTimers.set(roomCode, timer);
}

function scheduleNextTurn(
  io: Server,
  roomCode: string
) {
  const existingTimer = resultsTimers.get(roomCode);

  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  let deadline = resultsDeadlines.get(roomCode);

  if (deadline === undefined) {
    deadline = Date.now() + WORD_TRAP_RESULTS_PAUSE_MS;
    resultsDeadlines.set(roomCode, deadline);
  }

  const delay = Math.max(0, deadline - Date.now());

  const timer = setTimeout(() => {
    resultsTimers.delete(roomCode);
    resultsDeadlines.delete(roomCode);

    const result = advanceWordTrapTurn(roomCode);

    if (!result.success) {
      return;
    }

    if (result.game.phase === "leaderboard") {
      sendLeaderboard(io, roomCode);
      return;
    }

    sendPublicState(io, roomCode);

    scheduleTurnDeadline(
      io,
      roomCode,
      result.game.deadline
    );
  }, delay);

  resultsTimers.set(roomCode, timer);
}

function startGame(
  io: Server,
  room: Room
) {
  clearGameTimers(room.code);
  resultsDeadlines.delete(room.code);

  const game = startWordTrapGame(room);

  sendPublicState(io, room.code);

  scheduleTurnDeadline(
    io,
    room.code,
    game.deadline
  );

  console.log(
    `Word Trap started in room ${room.code} with ${game.playerIds.length} players`
  );
}

function getPublicUpdate(roomCode: string) {
  const game = wordTrapGames.get(roomCode);

  if (!game) {
    return null;
  }

  if (game.phase === "leaderboard") {
    return {
      phase: "leaderboard" as const,
      leaderboard: getWordTrapLeaderboard(game),
      scores: { ...game.scores },
    };
  }

  return getWordTrapPublicState(game);
}

const wordTrapModule: GameModule = {
  id: "word-trap",

  start(io, room) {
    startGame(io, room);
  },

  canRestart(room) {
    return (
      wordTrapGames.get(room.code)?.phase === "leaderboard"
    );
  },

  restart(io, room) {
    startGame(io, room);
  },

  reset(room) {
    clearGameTimers(room.code);
    resultsDeadlines.delete(room.code);
    resetWordTrapGame(room);
  },

  registerHandlers(io, socket: Socket) {
    socket.on(
      "submit-word-trap-guess",
      (
        payload: { guess: string },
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

        if (
          !room ||
          !room.hasStarted ||
          room.selectedGameId !== "word-trap"
        ) {
          callback?.({
            success: false,
            error: "Word Trap is not active in this room.",
          });
          return;
        }

        const result = submitWordTrapGuess(
          roomCode,
          playerId,
          payload?.guess ?? ""
        );

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        const turnTimer = turnTimers.get(roomCode);

        if (turnTimer) {
          clearTimeout(turnTimer);
          turnTimers.delete(roomCode);
        }

        resultsDeadlines.set(
          roomCode,
          Date.now() + WORD_TRAP_RESULTS_PAUSE_MS
        );

        sendPublicState(io, roomCode);
        scheduleNextTurn(io, roomCode);

        callback?.({ success: true });
      }
    );
  },

  sendPrivateInfo(io, room, playerId) {
    sendPrivateState(io, room.code, playerId);
  },

  sendGameState(io, room, playerId) {
    const update = getPublicUpdate(room.code);

    if (!update) {
      return;
    }

    io.to(playerId).emit("word-trap-game-update", update);
    sendPrivateState(io, room.code, playerId);

    const game = wordTrapGames.get(room.code);

    if (!game) {
      return;
    }

    if (game.phase === "clue") {
      scheduleTurnDeadline(
        io,
        room.code,
        game.deadline
      );
    } else if (game.phase === "turn-results") {
      scheduleNextTurn(io, room.code);
    }
  },
};

export default wordTrapModule;

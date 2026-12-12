import type { Server, Socket } from "socket.io";
import type { Room } from "../types";
import { rooms } from "../rooms";
import type { GameModule } from "./types";
import {
  prepareTriviaBlitz,
  startTriviaBlitzGame,
  getTriviaPublicQuestion,
  submitTriviaAnswer,
  haveAllTriviaPlayersAnswered,
  finishTriviaQuestion,
  getTriviaPlayerResult,
  advanceTriviaQuestion,
  getTriviaLeaderboard,
  resetTriviaBlitzGame,
  triviaBlitzGames,
  TRIVIA_RESULTS_PAUSE_MS,
} from "../triviaBlitz";

const questionTimers = new Map<string, ReturnType<typeof setTimeout>>();
const resultsTimers = new Map<string, ReturnType<typeof setTimeout>>();

// Keep the original results deadline so reconnecting players
// don't restart the 5-second pause.
const resultsDeadlines = new Map<string, number>();

function clearGameTimers(roomCode: string) {
  const questionTimer = questionTimers.get(roomCode);
  const resultsTimer = resultsTimers.get(roomCode);

  if (questionTimer) {
    clearTimeout(questionTimer);
    questionTimers.delete(roomCode);
  }

  if (resultsTimer) {
    clearTimeout(resultsTimer);
    resultsTimers.delete(roomCode);
  }
}

function sendPlayerState(
  io: Server,
  roomCode: string,
  playerId: string
) {
  const game = triviaBlitzGames.get(roomCode);

  if (!game) {
    return;
  }

  io.to(playerId).emit("trivia-player-state", {
    hasAnswered: Object.prototype.hasOwnProperty.call(
      game.answers,
      playerId
    ),
    result:
      game.phase === "results"
        ? getTriviaPlayerResult(game, playerId)
        : null,
  });
}

function sendQuestion(
  io: Server,
  roomCode: string
) {
  const game = triviaBlitzGames.get(roomCode);

  if (!game || game.phase !== "question") {
    return;
  }

  const question = getTriviaPublicQuestion(game);

  if (!question) {
    return;
  }

  io.to(roomCode).emit("trivia-game-update", {
    phase: "question",
    question,
    answersSubmitted: Object.keys(game.answers).length,
    totalPlayers: game.playerIds.length,
  });

  for (const playerId of game.playerIds) {
    sendPlayerState(io, roomCode, playerId);
  }

  scheduleQuestionDeadline(io, roomCode, game.deadline);
}

function sendResults(
  io: Server,
  roomCode: string
) {
  const game = triviaBlitzGames.get(roomCode);

  if (!game || game.phase !== "results") {
    return;
  }

  const question = game.questions[game.currentQuestionIndex];

  if (!question) {
    return;
  }

  io.to(roomCode).emit("trivia-game-update", {
    phase: "results",
    questionNumber: game.currentQuestionIndex + 1,
    totalQuestions: game.questions.length,
    correctAnswer: question.correctAnswer,
  });

  for (const playerId of game.playerIds) {
    sendPlayerState(io, roomCode, playerId);
  }

  scheduleNextQuestion(io, roomCode);
}

function sendLeaderboard(
  io: Server,
  roomCode: string
) {
  const game = triviaBlitzGames.get(roomCode);

  if (!game || game.phase !== "leaderboard") {
    return;
  }

  io.to(roomCode).emit("trivia-game-update", {
    phase: "leaderboard",
    leaderboard: getTriviaLeaderboard(game),
  });

  for (const playerId of game.playerIds) {
    sendPlayerState(io, roomCode, playerId);
  }
}

function scheduleQuestionDeadline(
  io: Server,
  roomCode: string,
  deadline: number
) {
  const existingTimer = questionTimers.get(roomCode);

  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  const delay = Math.max(0, deadline - Date.now());

  const timer = setTimeout(() => {
    questionTimers.delete(roomCode);
    finishQuestion(io, roomCode);
  }, delay);

  questionTimers.set(roomCode, timer);
}

function scheduleNextQuestion(
  io: Server,
  roomCode: string
) {
  const existingTimer = resultsTimers.get(roomCode);

  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  // Use the existing deadline when reconnecting.
  // Only create one if this is the first scheduling attempt.
  let deadline = resultsDeadlines.get(roomCode);

  if (deadline === undefined) {
    deadline = Date.now() + TRIVIA_RESULTS_PAUSE_MS;
    resultsDeadlines.set(roomCode, deadline);
  }

  const delay = Math.max(0, deadline - Date.now());

  const timer = setTimeout(() => {
    resultsTimers.delete(roomCode);
    resultsDeadlines.delete(roomCode);

    const result = advanceTriviaQuestion(roomCode);

    if (!result.success) {
      return;
    }

    if (result.game.phase === "leaderboard") {
      sendLeaderboard(io, roomCode);
      return;
    }

    sendQuestion(io, roomCode);
  }, delay);

  resultsTimers.set(roomCode, timer);
}

function finishQuestion(
  io: Server,
  roomCode: string
) {
  const game = triviaBlitzGames.get(roomCode);

  if (!game || game.phase !== "question") {
    return;
  }

  const result = finishTriviaQuestion(roomCode);

  if (!result.success) {
    return;
  }

  const questionTimer = questionTimers.get(roomCode);

  if (questionTimer) {
    clearTimeout(questionTimer);
    questionTimers.delete(roomCode);
  }

  // Start the results pause once, using an absolute deadline.
  resultsDeadlines.set(
    roomCode,
    Date.now() + TRIVIA_RESULTS_PAUSE_MS
  );

  sendResults(io, roomCode);
}

function getPublicUpdate(roomCode: string) {
  const game = triviaBlitzGames.get(roomCode);

  if (!game) {
    return null;
  }

  if (game.phase === "question") {
    return {
      phase: "question" as const,
      question: getTriviaPublicQuestion(game),
      answersSubmitted: Object.keys(game.answers).length,
      totalPlayers: game.playerIds.length,
    };
  }

  if (game.phase === "results") {
    const question = game.questions[game.currentQuestionIndex];

    return {
      phase: "results" as const,
      questionNumber: game.currentQuestionIndex + 1,
      totalQuestions: game.questions.length,
      correctAnswer: question?.correctAnswer ?? "",
    };
  }

  return {
    phase: "leaderboard" as const,
    leaderboard: getTriviaLeaderboard(game),
  };
}

const triviaBlitzModule: GameModule = {
  id: "trivia-blitz",

  async prepare(_io, room) {
    await prepareTriviaBlitz(room);
  },

  start(io, room) {
    clearGameTimers(room.code);
    resultsDeadlines.delete(room.code);

    try {
      const game = startTriviaBlitzGame(room);

      sendQuestion(io, room.code);

      console.log(
        `Trivia Blitz started in room ${room.code} with ${game.playerIds.length} players`
      );
    } catch (error) {
      resetTriviaBlitzGame(room);

      console.error(
        `Failed to start Trivia Blitz in room ${room.code}:`,
        error
      );

      throw error;
    }
  },

  canRestart(room) {
    return (
      triviaBlitzGames.get(room.code)?.phase === "leaderboard"
    );
  },

  restart(io, room) {
    clearGameTimers(room.code);
    resultsDeadlines.delete(room.code);
    this.start(io, room);
  },

  reset(room) {
    clearGameTimers(room.code);
    resultsDeadlines.delete(room.code);
    resetTriviaBlitzGame(room);
  },

  registerHandlers(_io, socket: Socket) {
    socket.on(
      "submit-trivia-answer",
      (
        payload: { answer: string },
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
          room.selectedGameId !== "trivia-blitz"
        ) {
          callback?.({
            success: false,
            error: "Trivia Blitz is not active in this room.",
          });
          return;
        }

        const result = submitTriviaAnswer(
          roomCode,
          playerId,
          payload?.answer ?? ""
        );

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        const game = result.game;

        sendPlayerState(_io, roomCode, playerId);

        if (game.phase === "question") {
          _io.to(roomCode).emit("trivia-game-update", {
            phase: "question",
            question: getTriviaPublicQuestion(game),
            answersSubmitted: Object.keys(game.answers).length,
            totalPlayers: game.playerIds.length,
          });

          if (haveAllTriviaPlayersAnswered(game)) {
            finishQuestion(_io, roomCode);
          }
        }

        callback?.({ success: true });
      }
    );
  },

  sendPrivateInfo(io, room, playerId) {
    sendPlayerState(io, room.code, playerId);
  },

  sendGameState(io, room, playerId) {
    const update = getPublicUpdate(room.code);

    if (!update) {
      return;
    }

    io.to(playerId).emit("trivia-game-update", update);
    sendPlayerState(io, room.code, playerId);

    const game = triviaBlitzGames.get(room.code);

    if (!game) {
      return;
    }

    // Recreate the appropriate timer after reconnecting.
    // Neither the question deadline nor results deadline is extended.
    if (game.phase === "question") {
      scheduleQuestionDeadline(io, room.code, game.deadline);
    } else if (game.phase === "results") {
      scheduleNextQuestion(io, room.code);
    }
  },
};

export default triviaBlitzModule;

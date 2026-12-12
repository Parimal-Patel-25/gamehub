
import type { Server, Socket } from "socket.io";
import type { Room } from "../types";
import { rooms } from "../rooms";
import type { GameModule } from "./types";
import {
  startDrawGuessGame,
  updateDrawGuessDrawing,
  submitDrawGuessDrawing,
  submitDrawGuess,
  submitClassicGuess,
  finishDrawGuessAction,
  advanceClassicTurn,
  advanceDrawPassRound,
  submitBestArtistVote,
  getDrawGuessPublicState,
  getDrawGuessPrivateState,
  getDrawGuessLeaderboard,
  getBestArtistResults,
  resetDrawGuessGame,
  drawGuessGames,
  DRAW_GUESS_RESULTS_PAUSE_MS,
  DRAW_PASS_REVEAL_PAUSE_MS,
  type DrawGuessMode,
  type DrawGuessStroke,
} from "../drawGuess";

type DrawGuessSettings = {
  mode: DrawGuessMode;
  votingEnabled: boolean;
};

const DEFAULT_SETTINGS: DrawGuessSettings = {
  mode: "classic",
  votingEnabled: true,
};

const gameSettings = new Map<string, DrawGuessSettings>();

const turnTimers = new Map<
  string,
  ReturnType<typeof setTimeout>
>();

const transitionTimers = new Map<
  string,
  ReturnType<typeof setTimeout>
>();

const transitionDeadlines = new Map<string, number>();

function clearGameTimers(roomCode: string) {
  const turnTimer = turnTimers.get(roomCode);
  const transitionTimer = transitionTimers.get(roomCode);

  if (turnTimer) {
    clearTimeout(turnTimer);
    turnTimers.delete(roomCode);
  }

  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimers.delete(roomCode);
  }
}

function getRoomSettings(roomCode: string): DrawGuessSettings {
  return gameSettings.get(roomCode) ?? DEFAULT_SETTINGS;
}

function sendSettingsToPlayer(
  io: Server,
  roomCode: string,
  playerId: string
) {
  io.to(playerId).emit(
    "draw-guess-settings-update",
    getRoomSettings(roomCode)
  );
}

function sendPrivateState(
  io: Server,
  roomCode: string,
  playerId: string
) {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return;
  }

  io.to(playerId).emit(
    "draw-guess-player-state",
    getDrawGuessPrivateState(game, playerId)
  );
}

function sendPublicState(
  io: Server,
  roomCode: string
) {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return;
  }

  io.to(roomCode).emit(
    "draw-guess-game-update",
    getDrawGuessPublicState(game)
  );

  if (game.phase === "leaderboard") {
    io.to(roomCode).emit("draw-guess-game-update", {
      phase: "leaderboard",
      leaderboard: getDrawGuessLeaderboard(game),
      scores: { ...game.scores },
    });
  }

  if (game.phase === "game-over") {
    io.to(roomCode).emit("draw-guess-game-update", {
      ...getDrawGuessPublicState(game),
      phase: "game-over",
      bestArtistResults: game.votingEnabled
        ? getBestArtistResults(game)
        : [],
    });
  }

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

    const result = finishDrawGuessAction(roomCode);

    if (!result.success) {
      return;
    }

    sendPublicState(io, roomCode);

    if (
      result.game.phase === "drawing" ||
      result.game.phase === "guessing"
    ) {
      scheduleTurnDeadline(
        io,
        roomCode,
        result.game.deadline
      );
    } else {
      scheduleNextPhase(io, roomCode);
    }
  }, delay);

  turnTimers.set(roomCode, timer);
}

function scheduleNextPhase(
  io: Server,
  roomCode: string
) {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return;
  }

  if (
    game.phase !== "turn-results" &&
    game.phase !== "reveal"
  ) {
    return;
  }

  const existingTimer = transitionTimers.get(roomCode);

  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  let deadline = transitionDeadlines.get(roomCode);

  if (deadline === undefined) {
    deadline =
      Date.now() +
      (game.mode === "draw-pass"
        ? DRAW_PASS_REVEAL_PAUSE_MS
        : DRAW_GUESS_RESULTS_PAUSE_MS);

    transitionDeadlines.set(roomCode, deadline);
  }

  const delay = Math.max(0, deadline - Date.now());

  const timer = setTimeout(() => {
    transitionTimers.delete(roomCode);
    transitionDeadlines.delete(roomCode);

    const currentGame = drawGuessGames.get(roomCode);

    if (!currentGame) {
      return;
    }

    const result =
      currentGame.mode === "classic"
        ? advanceClassicTurn(roomCode)
        : advanceDrawPassRound(roomCode);

    if (!result.success) {
      return;
    }

    sendPublicState(io, roomCode);

    if (
      result.game.phase === "drawing" ||
      result.game.phase === "guessing"
    ) {
      scheduleTurnDeadline(
        io,
        roomCode,
        result.game.deadline
      );
    }
  }, delay);

  transitionTimers.set(roomCode, timer);
}

function startGame(
  io: Server,
  room: Room
) {
  clearGameTimers(room.code);
  transitionDeadlines.delete(room.code);

  const settings = getRoomSettings(room.code);

  const game = startDrawGuessGame(
    room,
    settings.mode,
    settings.votingEnabled
  );

  sendPublicState(io, room.code);

  scheduleTurnDeadline(
    io,
    room.code,
    game.deadline
  );

  console.log(
    `Draw & Guess started in room ${room.code} in ${game.mode} mode with ${game.playerIds.length} players`
  );
}

function getPublicUpdate(roomCode: string) {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return null;
  }

  if (game.phase === "leaderboard") {
    return {
      phase: "leaderboard" as const,
      leaderboard: getDrawGuessLeaderboard(game),
      scores: { ...game.scores },
    };
  }

  if (game.phase === "game-over") {
    return {
      ...getDrawGuessPublicState(game),
      phase: "game-over" as const,
      bestArtistResults: game.votingEnabled
        ? getBestArtistResults(game)
        : [],
    };
  }

  return getDrawGuessPublicState(game);
}

function isActiveDrawGuessRoom(
  room: Room | undefined
): room is Room {
  return Boolean(
    room &&
    room.hasStarted &&
    room.selectedGameId === "draw-guess"
  );
}

const drawGuessModule: GameModule = {
  id: "draw-guess",

  start(io, room) {
    startGame(io, room);
  },

  canRestart(room) {
    const game = drawGuessGames.get(room.code);

    return (
      (game?.mode === "classic" &&
        game.phase === "leaderboard") ||
      (game?.mode === "draw-pass" &&
        game.phase === "game-over")
    );
  },

  restart(io, room) {
    startGame(io, room);
  },

  reset(room) {
    clearGameTimers(room.code);
    transitionDeadlines.delete(room.code);
    gameSettings.delete(room.code);
    resetDrawGuessGame(room);
  },

  registerHandlers(io, socket: Socket) {
    socket.on(
      "request-draw-guess-settings",
      () => {
        const roomCode = socket.data.roomCode;
        const playerId = socket.data.playerId;

        if (!roomCode || !playerId) {
          return;
        }

        const room = rooms.get(roomCode);

        if (
          !room ||
          room.selectedGameId !== "draw-guess"
        ) {
          return;
        }

        const player = room.players.find(
          (entry) => entry.id === playerId
        );

        if (!player) {
          return;
        }

        sendSettingsToPlayer(io, roomCode, playerId);
      }
    );

    socket.on(
      "set-draw-guess-settings",
      (
        payload: {
          mode?: DrawGuessMode;
          votingEnabled?: boolean;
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
        const player = room?.players.find(
          (entry) => entry.id === playerId
        );

        if (
          !room ||
          room.hasStarted ||
          room.selectedGameId !== "draw-guess"
        ) {
          callback?.({
            success: false,
            error: "Draw & Guess is not available for settings.",
          });
          return;
        }

        if (!player?.isHost) {
          callback?.({
            success: false,
            error: "Only the host can change game settings.",
          });
          return;
        }

        const currentSettings = getRoomSettings(roomCode);

        const nextMode = payload?.mode ?? currentSettings.mode;
        const nextVoting =
          payload?.votingEnabled ?? currentSettings.votingEnabled;

        if (
          nextMode !== "classic" &&
          nextMode !== "draw-pass"
        ) {
          callback?.({
            success: false,
            error: "Invalid game mode.",
          });
          return;
        }

        if (
          nextMode === "draw-pass" &&
          (
            room.players.length < 4 ||
            room.players.length > 8 ||
            room.players.length % 2 !== 0
          )
        ) {
          callback?.({
            success: false,
            error: "Draw & Pass requires 4, 6, or 8 players.",
          });
          return;
        }

        const updatedSettings = {
          mode: nextMode,
          votingEnabled: nextVoting,
        };

        gameSettings.set(roomCode, updatedSettings);

        io.to(roomCode).emit(
          "draw-guess-settings-update",
          updatedSettings
        );

        callback?.({ success: true });
      }
    );

    socket.on(
      "update-draw-guess-drawing",
      (
        payload: { drawing: DrawGuessStroke[] },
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

        if (!isActiveDrawGuessRoom(room)) {
          callback?.({
            success: false,
            error: "Draw & Guess is not active in this room.",
          });
          return;
        }

        const result = updateDrawGuessDrawing(
          roomCode,
          playerId,
          payload?.drawing ?? []
        );

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        if (result.game.mode === "classic") {
          io.to(roomCode).emit(
            "draw-guess-game-update",
            getDrawGuessPublicState(result.game)
          );
        }

        callback?.({ success: true });
      }
    );

    socket.on(
      "submit-draw-guess-drawing",
      (
        payload: { drawing: DrawGuessStroke[] },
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

        if (!isActiveDrawGuessRoom(room)) {
          callback?.({
            success: false,
            error: "Draw & Guess is not active in this room.",
          });
          return;
        }

        const result = submitDrawGuessDrawing(
          roomCode,
          playerId,
          payload?.drawing ?? []
        );

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        sendPublicState(io, roomCode);
        scheduleNextPhase(io, roomCode);

        if (
          result.game.phase === "drawing" ||
          result.game.phase === "guessing"
        ) {
          scheduleTurnDeadline(
            io,
            roomCode,
            result.game.deadline
          );
        }

        callback?.({ success: true });
      }
    );

    socket.on(
      "submit-draw-guess-guess",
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

        if (!isActiveDrawGuessRoom(room)) {
          callback?.({
            success: false,
            error: "Draw & Guess is not active in this room.",
          });
          return;
        }

        const result = submitDrawGuess(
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

        sendPublicState(io, roomCode);
        scheduleNextPhase(io, roomCode);

        if (
          result.game.phase === "drawing" ||
          result.game.phase === "guessing"
        ) {
          scheduleTurnDeadline(
            io,
            roomCode,
            result.game.deadline
          );
        }

        callback?.({ success: true });
      }
    );

    socket.on(
      "submit-draw-guess-classic-guess",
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

        if (!isActiveDrawGuessRoom(room)) {
          callback?.({
            success: false,
            error: "Draw & Guess is not active in this room.",
          });
          return;
        }

        const result = submitClassicGuess(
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

        transitionDeadlines.set(
          roomCode,
          Date.now() + DRAW_GUESS_RESULTS_PAUSE_MS
        );

        sendPublicState(io, roomCode);
        scheduleNextPhase(io, roomCode);

        callback?.({ success: true });
      }
    );

    socket.on(
      "submit-draw-guess-best-artist-vote",
      (
        payload: { artistId: string },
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

        if (!isActiveDrawGuessRoom(room)) {
          callback?.({
            success: false,
            error: "Draw & Guess is not active in this room.",
          });
          return;
        }

        const result = submitBestArtistVote(
          roomCode,
          playerId,
          payload?.artistId ?? ""
        );

        if (!result.success) {
          callback?.({
            success: false,
            error: result.error,
          });
          return;
        }

        sendPublicState(io, roomCode);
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

    io.to(playerId).emit("draw-guess-game-update", update);
    sendPrivateState(io, room.code, playerId);

    const game = drawGuessGames.get(room.code);

    if (!game) {
      return;
    }

    if (
      game.phase === "drawing" ||
      game.phase === "guessing"
    ) {
      scheduleTurnDeadline(
        io,
        room.code,
        game.deadline
      );
    } else if (
      game.phase === "turn-results" ||
      game.phase === "reveal"
    ) {
      scheduleNextPhase(io, room.code);
    }
  },
};

export default drawGuessModule;

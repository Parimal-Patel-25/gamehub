
import type { Room } from "./types";

export type DrawGuessMode = "classic" | "draw-pass";

export type DrawGuessPhase =
  | "drawing"
  | "guessing"
  | "turn-results"
  | "reveal"
  | "leaderboard"
  | "voting"
  | "game-over";

export type DrawGuessPoint = {
  x: number;
  y: number;
};

export type DrawGuessStroke = {
  color: string;
  width: number;
  points: DrawGuessPoint[];
};

export type DrawGuessAction = {
  playerId: string;
  type: "draw" | "guess";
};

export type DrawGuessChainEntry = {
  playerId: string;
  type: "drawing" | "guess";
  drawing?: DrawGuessStroke[];
  guess?: string;
};

export type DrawGuessCompletedRound = {
  roundNumber: number;
  startingPlayerId: string;
  originalWord: string;
  chain: DrawGuessChainEntry[];
};

export type DrawGuessLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

export type DrawGuessGameState = {
  roomCode: string;
  mode: DrawGuessMode;
  playerIds: string[];
  phase: DrawGuessPhase;
  deadline: number;
  currentWord: string;
  currentActionIndex: number;
  actions: DrawGuessAction[];
  currentDrawing: DrawGuessStroke[];
  chain: DrawGuessChainEntry[];
  completedRounds: DrawGuessCompletedRound[];
  roundIndex: number;
  votingEnabled: boolean;
  votes: Record<string, string>;
  scores: Record<string, number>;
  guessedById: string | null;
  createdAt: number;
};

export type DrawGuessActionResult =
  | { success: true; game: DrawGuessGameState }
  | { success: false; error: string };

export const DRAW_GUESS_DRAW_DURATION_MS = 60_000;
export const DRAW_GUESS_GUESS_DURATION_MS = 20_000;
export const DRAW_GUESS_RESULTS_PAUSE_MS = 2_500;
export const DRAW_PASS_REVEAL_PAUSE_MS = 12_000;

const WORD_BANK = [
  "Airplane",
  "Alligator",
  "Astronaut",
  "Backpack",
  "Basketball",
  "Beach",
  "Bicycle",
  "Butterfly",
  "Campfire",
  "Camera",
  "Castle",
  "Cat",
  "Chocolate",
  "Dinosaur",
  "Dolphin",
  "Dragon",
  "Elephant",
  "Fireworks",
  "Football",
  "Ghost",
  "Giraffe",
  "Guitar",
  "Helicopter",
  "Jellyfish",
  "Kangaroo",
  "Lighthouse",
  "Mermaid",
  "Mountain",
  "Octopus",
  "Penguin",
  "Pineapple",
  "Pirate",
  "Rainbow",
  "Robot",
  "Roller coaster",
  "Shark",
  "Spaceship",
  "Spider",
  "Submarine",
  "Telescope",
  "Tornado",
  "Train",
  "Turtle",
  "Umbrella",
  "Volcano",
  "Waterfall",
  "Whale",
  "Wizard",
  "Zebra",
];

export const drawGuessGames = new Map<
  string,
  DrawGuessGameState
>();

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled;
}

function chooseWord(): string {
  return WORD_BANK[
    Math.floor(Math.random() * WORD_BANK.length)
  ];
}

function normalizeWord(word: string): string {
  return word.trim().replace(/\s+/g, " ").toLowerCase();
}

function getCurrentAction(
  game: DrawGuessGameState
): DrawGuessAction | null {
  return game.actions[game.currentActionIndex] ?? null;
}

function getCurrentDuration(
  action: DrawGuessAction
): number {
  return action.type === "draw"
    ? DRAW_GUESS_DRAW_DURATION_MS
    : DRAW_GUESS_GUESS_DURATION_MS;
}

function setNextAction(
  game: DrawGuessGameState
): void {
  game.currentActionIndex++;

  const nextAction = getCurrentAction(game);

  if (!nextAction) {
    completeDrawPassRound(game);
    return;
  }

  game.phase =
    nextAction.type === "draw"
      ? "drawing"
      : "guessing";

  game.currentDrawing = [];
  game.deadline =
    Date.now() + getCurrentDuration(nextAction);
}

function createClassicActions(
  playerIds: string[]
): DrawGuessAction[] {
  return playerIds.map((playerId) => ({
    playerId,
    type: "draw",
  }));
}

function createDrawPassActions(
  playerIds: string[],
  roundIndex: number
): DrawGuessAction[] {
  const startingPosition = roundIndex % playerIds.length;

  const roundPlayers = [
    ...playerIds.slice(startingPosition),
    ...playerIds.slice(0, startingPosition),
  ];

  return roundPlayers.map((playerId, index) => ({
    playerId,
    type: index % 2 === 0 ? "draw" : "guess",
  }));
}

function completeDrawPassRound(
  game: DrawGuessGameState
): void {
  const startingPlayerId =
    game.actions[0]?.playerId ?? game.playerIds[0];

  game.completedRounds.push({
    roundNumber: game.roundIndex + 1,
    startingPlayerId,
    originalWord: game.currentWord,
    chain: [...game.chain],
  });

  game.phase = "reveal";
  game.deadline = 0;
  game.currentDrawing = [];
}

function startDrawPassRound(
  game: DrawGuessGameState,
  roundIndex: number
): void {
  game.roundIndex = roundIndex;
  game.currentWord = chooseWord();
  game.currentActionIndex = 0;
  game.actions = createDrawPassActions(
    game.playerIds,
    roundIndex
  );
  game.currentDrawing = [];
  game.chain = [];
  game.guessedById = null;

  const firstAction = getCurrentAction(game);

  if (!firstAction || firstAction.type !== "draw") {
    throw new Error("A Draw & Pass round must start with a drawing turn.");
  }

  game.phase = "drawing";
  game.deadline =
    Date.now() + DRAW_GUESS_DRAW_DURATION_MS;
}

export function startDrawGuessGame(
  room: Room,
  mode: DrawGuessMode,
  votingEnabled = true
): DrawGuessGameState {
  const playerCount = room.players.length;

  if (playerCount < 3 || playerCount > 8) {
    throw new Error(
      "Draw & Guess requires 3 to 8 players."
    );
  }

  if (
    mode === "draw-pass" &&
    (playerCount < 4 || playerCount % 2 !== 0)
  ) {
    throw new Error(
      "Draw & Pass requires an even number of players: 4, 6, or 8."
    );
  }

  const playerIds = shuffle(
    room.players.map((player) => player.id)
  );

  const scores: Record<string, number> = {};

  for (const playerId of playerIds) {
    scores[playerId] = 0;
  }

  const game: DrawGuessGameState = {
    roomCode: room.code,
    mode,
    playerIds,
    phase: "drawing",
    deadline: Date.now() + DRAW_GUESS_DRAW_DURATION_MS,
    currentWord: chooseWord(),
    currentActionIndex: 0,
    actions: [],
    currentDrawing: [],
    chain: [],
    completedRounds: [],
    roundIndex: 0,
    votingEnabled,
    votes: {},
    scores,
    guessedById: null,
    createdAt: Date.now(),
  };

  if (mode === "classic") {
    game.actions = createClassicActions(playerIds);
  } else {
    startDrawPassRound(game, 0);
  }

  drawGuessGames.set(room.code, game);

  return game;
}

export function getDrawGuessCurrentAction(
  game: DrawGuessGameState
): DrawGuessAction | null {
  return getCurrentAction(game);
}

export function getDrawGuessPrivateState(
  game: DrawGuessGameState,
  playerId: string
) {
  const action = getCurrentAction(game);

  if (!action || action.playerId !== playerId) {
    return {
      isCurrentPlayer: false,
      action: null,
      secretWord: null,
      prompt: null,
      drawing: null,
    };
  }

  if (game.mode === "classic") {
    return {
      isCurrentPlayer: true,
      action: action.type,
      secretWord:
        action.type === "draw" &&
        game.phase === "drawing"
          ? game.currentWord
          : null,
      prompt: null,
      drawing: null,
    };
  }

  const previousEntry =
    game.chain[game.chain.length - 1];

  return {
    isCurrentPlayer: true,
    action: action.type,
    secretWord:
      action.type === "draw" &&
      game.currentActionIndex === 0
        ? game.currentWord
        : null,
    prompt:
      action.type === "draw" &&
      game.currentActionIndex > 0
        ? previousEntry?.guess ?? null
        : null,
    drawing:
      action.type === "guess"
        ? previousEntry?.drawing ?? null
        : null,
  };
}

export function updateDrawGuessDrawing(
  roomCode: string,
  playerId: string,
  drawing: DrawGuessStroke[]
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (
    game.phase !== "drawing" ||
    Date.now() >= game.deadline
  ) {
    return {
      success: false,
      error: "The drawing turn is no longer active.",
    };
  }

  const action = getCurrentAction(game);

  if (
    !action ||
    action.type !== "draw" ||
    action.playerId !== playerId
  ) {
    return {
      success: false,
      error: "It is not your drawing turn.",
    };
  }

  game.currentDrawing = drawing;

  return { success: true, game };
}

export function submitDrawGuess(
  roomCode: string,
  playerId: string,
  guess: string
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (
    game.mode !== "draw-pass" ||
    game.phase !== "guessing" ||
    Date.now() >= game.deadline
  ) {
    return {
      success: false,
      error: "The guessing turn is no longer active.",
    };
  }

  const action = getCurrentAction(game);

  if (
    !action ||
    action.type !== "guess" ||
    action.playerId !== playerId
  ) {
    return {
      success: false,
      error: "It is not your guessing turn.",
    };
  }

  const trimmedGuess = guess.trim();

  if (!trimmedGuess) {
    return {
      success: false,
      error: "Enter your guess first.",
    };
  }

  game.chain.push({
    playerId,
    type: "guess",
    guess: trimmedGuess,
  });

  setNextAction(game);

  return { success: true, game };
}

export function submitClassicGuess(
  roomCode: string,
  playerId: string,
  guess: string
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (
    game.mode !== "classic" ||
    game.phase !== "drawing" ||
    Date.now() >= game.deadline
  ) {
    return {
      success: false,
      error: "This turn is no longer accepting guesses.",
    };
  }

  const action = getCurrentAction(game);

  if (!action || action.playerId === playerId) {
    return {
      success: false,
      error: "The artist cannot guess.",
    };
  }

  if (!game.playerIds.includes(playerId)) {
    return {
      success: false,
      error: "You are not part of this game.",
    };
  }

  if (
    normalizeWord(guess) !== normalizeWord(game.currentWord)
  ) {
    return {
      success: false,
      error: "Incorrect guess.",
    };
  }

  game.scores[playerId] =
    (game.scores[playerId] ?? 0) + 1;

  game.scores[action.playerId] =
    (game.scores[action.playerId] ?? 0) + 1;

  game.guessedById = playerId;
  game.phase = "turn-results";
  game.deadline = 0;

  return { success: true, game };
}

export function finishDrawGuessAction(
  roomCode: string
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (
    game.phase !== "drawing" &&
    game.phase !== "guessing"
  ) {
    return {
      success: false,
      error: "This action has already ended.",
    };
  }

  if (Date.now() < game.deadline) {
    return {
      success: false,
      error: "This action is still active.",
    };
  }

  const action = getCurrentAction(game);

  if (!action) {
    return {
      success: false,
      error: "No active action was found.",
    };
  }

  if (game.mode === "draw-pass") {
    if (action.type === "draw") {
      game.chain.push({
        playerId: action.playerId,
        type: "drawing",
        drawing: [...game.currentDrawing],
      });
    } else {
      game.chain.push({
        playerId: action.playerId,
        type: "guess",
        guess: "",
      });
    }

    setNextAction(game);
  } else {
    game.phase = "turn-results";
    game.deadline = 0;
    game.guessedById = null;
  }

  return { success: true, game };
}

export function submitDrawGuessDrawing(
  roomCode: string,
  playerId: string,
  drawing: DrawGuessStroke[]
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (
    game.mode !== "draw-pass" ||
    game.phase !== "drawing" ||
    Date.now() >= game.deadline
  ) {
    return {
      success: false,
      error: "The drawing turn is no longer active.",
    };
  }

  const action = getCurrentAction(game);

  if (
    !action ||
    action.type !== "draw" ||
    action.playerId !== playerId
  ) {
    return {
      success: false,
      error: "It is not your drawing turn.",
    };
  }

  game.chain.push({
    playerId,
    type: "drawing",
    drawing: [...drawing],
  });

  setNextAction(game);

  return { success: true, game };
}

export function advanceDrawPassRound(
  roomCode: string
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game || game.mode !== "draw-pass") {
    return {
      success: false,
      error: "Draw & Pass game not found.",
    };
  }

  if (game.phase !== "reveal") {
    return {
      success: false,
      error: "The current round has not finished.",
    };
  }

  const nextRoundIndex = game.roundIndex + 1;

  if (nextRoundIndex >= game.playerIds.length) {
    game.deadline = 0;

    if (game.votingEnabled) {
      game.phase = "voting";
    } else {
      game.phase = "game-over";
    }

    return { success: true, game };
  }

  startDrawPassRound(game, nextRoundIndex);

  return { success: true, game };
}

export function submitBestArtistVote(
  roomCode: string,
  voterId: string,
  artistId: string
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game || game.mode !== "draw-pass") {
    return {
      success: false,
      error: "Draw & Pass game not found.",
    };
  }

  if (game.phase !== "voting") {
    return {
      success: false,
      error: "Voting is not currently open.",
    };
  }

  if (
    !game.playerIds.includes(voterId) ||
    !game.playerIds.includes(artistId)
  ) {
    return {
      success: false,
      error: "Invalid player selection.",
    };
  }

  if (voterId === artistId) {
    return {
      success: false,
      error: "You cannot vote for yourself.",
    };
  }

  if (game.votes[voterId]) {
    return {
      success: false,
      error: "You have already voted.",
    };
  }

  game.votes[voterId] = artistId;

  if (
    Object.keys(game.votes).length === game.playerIds.length
  ) {
    game.phase = "game-over";
    game.deadline = 0;
  }

  return { success: true, game };
}

export function getBestArtistResults(
  game: DrawGuessGameState
): {
  playerId: string;
  votes: number;
}[] {
  const voteCounts: Record<string, number> = {};

  for (const playerId of game.playerIds) {
    voteCounts[playerId] = 0;
  }

  for (const artistId of Object.values(game.votes)) {
    voteCounts[artistId] =
      (voteCounts[artistId] ?? 0) + 1;
  }

  const highestVotes = Math.max(
    0,
    ...Object.values(voteCounts)
  );

  if (highestVotes === 0) {
    return [];
  }

  return game.playerIds
    .filter(
      (playerId) => voteCounts[playerId] === highestVotes
    )
    .map((playerId) => ({
      playerId,
      votes: voteCounts[playerId],
    }));
}

export function advanceClassicTurn(
  roomCode: string
): DrawGuessActionResult {
  const game = drawGuessGames.get(roomCode);

  if (!game || game.mode !== "classic") {
    return { success: false, error: "Classic game not found." };
  }

  if (game.phase !== "turn-results") {
    return {
      success: false,
      error: "The current turn has not ended.",
    };
  }

  game.currentActionIndex++;

  if (game.currentActionIndex >= game.actions.length) {
    game.phase = "leaderboard";
    game.deadline = 0;
    return { success: true, game };
  }

  game.currentWord = chooseWord();
  game.currentDrawing = [];
  game.guessedById = null;
  game.phase = "drawing";
  game.deadline =
    Date.now() + DRAW_GUESS_DRAW_DURATION_MS;

  return { success: true, game };
}

export function getDrawGuessLeaderboard(
  game: DrawGuessGameState
): DrawGuessLeaderboardEntry[] {
  return [...game.playerIds]
    .sort(
      (a, b) =>
        (game.scores[b] ?? 0) - (game.scores[a] ?? 0)
    )
    .map((playerId, index) => ({
      playerId,
      score: game.scores[playerId] ?? 0,
      placement: index + 1,
    }));
}

export function getDrawGuessPublicState(
  game: DrawGuessGameState
) {
  const action = getCurrentAction(game);
  const currentRound =
    game.completedRounds[game.completedRounds.length - 1];

  return {
    mode: game.mode,
    phase: game.phase,
    currentPlayerId: action?.playerId ?? null,
    action: action?.type ?? null,
    actionNumber: game.currentActionIndex + 1,
    totalActions: game.actions.length,
    deadline: game.deadline,
    guessedById: game.guessedById,
    scores:
      game.mode === "classic"
        ? { ...game.scores }
        : undefined,
    drawing:
      game.mode === "classic" &&
      game.phase === "drawing"
        ? game.currentDrawing
        : null,
    answer:
      game.phase === "turn-results"
        ? game.currentWord
        : null,
    roundNumber:
      game.mode === "draw-pass"
        ? game.roundIndex + 1
        : undefined,
    totalRounds:
      game.mode === "draw-pass"
        ? game.playerIds.length
        : undefined,
    votingEnabled:
      game.mode === "draw-pass"
        ? game.votingEnabled
        : undefined,
    chain:
      game.mode === "draw-pass" &&
      game.phase === "reveal"
        ? [...game.chain]
        : undefined,
    originalWord:
      game.mode === "draw-pass" &&
      game.phase === "reveal"
        ? currentRound?.originalWord ?? game.currentWord
        : undefined,
    completedRounds:
      game.mode === "draw-pass"
        ? game.completedRounds.length
        : undefined,
    hasVoted:
      game.phase === "voting"
        ? Object.keys(game.votes).length
        : undefined,
    bestArtistResults:
      game.phase === "game-over" &&
      game.mode === "draw-pass" &&
      game.votingEnabled
        ? getBestArtistResults(game)
        : undefined,
  };
}

export function resetDrawGuessGame(room: Room): void {
  drawGuessGames.delete(room.code);
}

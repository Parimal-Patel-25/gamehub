
import type { Room } from "./types";

export type WordTrapPhase =
  | "clue"
  | "turn-results"
  | "leaderboard";

export type WordTrapGameState = {
  roomCode: string;
  playerIds: string[];
  turnOrder: string[];
  turnIndex: number;
  currentWord: string;
  phase: WordTrapPhase;
  deadline: number;
  scores: Record<string, number>;
  turnsPlayed: Record<string, number>;
  guessedById: string | null;
  createdAt: number;
};

export type WordTrapLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

export type WordTrapActionResult =
  | { success: true; game: WordTrapGameState }
  | { success: false; error: string };

export const WORD_TRAP_TURN_DURATION_MS = 60_000;
export const WORD_TRAP_RESULTS_PAUSE_MS = 2_500;
export const WORD_TRAP_TURNS_PER_PLAYER = 3;

const WORD_BANK = [
  "Airplane",
  "Airport",
  "Alarm clock",
  "Alligator",
  "Ambulance",
  "Astronaut",
  "Backpack",
  "Basketball",
  "Beach",
  "Bicycle",
  "Birthday",
  "Blender",
  "Bookstore",
  "Bridge",
  "Butterfly",
  "Calculator",
  "Campfire",
  "Camera",
  "Castle",
  "Caterpillar",
  "Chocolate",
  "Clock",
  "Compass",
  "Crocodile",
  "Desert",
  "Dinosaur",
  "Dolphin",
  "Dragon",
  "Drum",
  "Elevator",
  "Elephant",
  "Firefighter",
  "Fireworks",
  "Flashlight",
  "Football",
  "Fountain",
  "Fridge",
  "Galaxy",
  "Ghost",
  "Giraffe",
  "Glacier",
  "Guitar",
  "Helicopter",
  "Hockey",
  "Hospital",
  "Hurricane",
  "Island",
  "Jellyfish",
  "Jungle",
  "Kangaroo",
  "Keyboard",
  "Lighthouse",
  "Lightning",
  "Lighthouse",
  "Magnet",
  "Marathon",
  "Mermaid",
  "Microscope",
  "Mountain",
  "Museum",
  "Newspaper",
  "Octopus",
  "Orchestra",
  "Oxygen",
  "Parachute",
  "Penguin",
  "Piano",
  "Pineapple",
  "Pirate",
  "Planet",
  "Police officer",
  "Popcorn",
  "Rainbow",
  "Robot",
  "Roller coaster",
  "Sandwich",
  "Satellite",
  "Scarecrow",
  "Shark",
  "Skateboard",
  "Snowflake",
  "Spaceship",
  "Spider",
  "Stadium",
  "Statue",
  "Submarine",
  "Sunglasses",
  "Telescope",
  "Thunderstorm",
  "Tornado",
  "Train",
  "Treasure",
  "Trophy",
  "Turtle",
  "Umbrella",
  "Volcano",
  "Waterfall",
  "Whale",
  "Windmill",
  "Wizard",
  "Zebra",
];

export const wordTrapGames = new Map<
  string,
  WordTrapGameState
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

function chooseWord(previousWord?: string): string {
  const availableWords = WORD_BANK.filter(
    (word) => word !== previousWord
  );

  const words =
    availableWords.length > 0
      ? availableWords
      : WORD_BANK;

  return words[Math.floor(Math.random() * words.length)];
}

function normalizeWord(word: string): string {
  return word.trim().replace(/\s+/g, " ").toLowerCase();
}

export function startWordTrapGame(
  room: Room
): WordTrapGameState {
  if (room.players.length < 3) {
    throw new Error(
      "Word Trap requires at least 3 players."
    );
  }

  const playerIds = room.players.map(
    (player) => player.id
  );

  const randomizedPlayers = shuffle(playerIds);

  // Each player gets three turns as clue-giver.
  // The randomized order is repeated for three rounds.
  const turnOrder = Array.from(
    { length: WORD_TRAP_TURNS_PER_PLAYER },
    () => randomizedPlayers
  ).flat();

  const scores: Record<string, number> = {};
  const turnsPlayed: Record<string, number> = {};

  for (const playerId of playerIds) {
    scores[playerId] = 0;
    turnsPlayed[playerId] = 0;
  }

  const firstClueGiver = turnOrder[0];

  turnsPlayed[firstClueGiver] = 1;

  const game: WordTrapGameState = {
    roomCode: room.code,
    playerIds,
    turnOrder,
    turnIndex: 0,
    currentWord: chooseWord(),
    phase: "clue",
    deadline: Date.now() + WORD_TRAP_TURN_DURATION_MS,
    scores,
    turnsPlayed,
    guessedById: null,
    createdAt: Date.now(),
  };

  wordTrapGames.set(room.code, game);

  return game;
}

export function submitWordTrapGuess(
  roomCode: string,
  playerId: string,
  guess: string
): WordTrapActionResult {
  const game = wordTrapGames.get(roomCode);

  if (!game) {
    return {
      success: false,
      error: "Game not found.",
    };
  }

  if (game.phase !== "clue") {
    return {
      success: false,
      error: "This turn is no longer accepting guesses.",
    };
  }

  if (!game.playerIds.includes(playerId)) {
    return {
      success: false,
      error: "You are not part of this game.",
    };
  }

  const clueGiverId = game.turnOrder[game.turnIndex];

  if (playerId === clueGiverId) {
    return {
      success: false,
      error: "The clue-giver cannot guess.",
    };
  }

  if (Date.now() >= game.deadline) {
    return {
      success: false,
      error: "Time is up.",
    };
  }

  const normalizedGuess = normalizeWord(guess);

  if (!normalizedGuess) {
    return {
      success: false,
      error: "Enter a guess first.",
    };
  }

  if (
    normalizedGuess !== normalizeWord(game.currentWord)
  ) {
    return {
      success: false,
      error: "Incorrect guess.",
    };
  }

  // The first correct guess ends the turn.
  game.scores[playerId] =
    (game.scores[playerId] ?? 0) + 1;

  game.scores[clueGiverId] =
    (game.scores[clueGiverId] ?? 0) + 1;

  game.guessedById = playerId;
  game.phase = "turn-results";

  return {
    success: true,
    game,
  };
}

export function finishWordTrapTurn(
  roomCode: string
): WordTrapActionResult {
  const game = wordTrapGames.get(roomCode);

  if (!game) {
    return {
      success: false,
      error: "Game not found.",
    };
  }

  if (game.phase !== "clue") {
    return {
      success: false,
      error: "This turn has already ended.",
    };
  }

  if (Date.now() < game.deadline) {
    return {
      success: false,
      error: "This turn is still active.",
    };
  }

  // No points are awarded when nobody guesses correctly.
  game.guessedById = null;
  game.phase = "turn-results";

  return {
    success: true,
    game,
  };
}

export function advanceWordTrapTurn(
  roomCode: string
): WordTrapActionResult {
  const game = wordTrapGames.get(roomCode);

  if (!game) {
    return {
      success: false,
      error: "Game not found.",
    };
  }

  if (game.phase !== "turn-results") {
    return {
      success: false,
      error: "The current turn has not ended.",
    };
  }

  game.turnIndex++;

  if (game.turnIndex >= game.turnOrder.length) {
    game.phase = "leaderboard";
    game.deadline = 0;

    return {
      success: true,
      game,
    };
  }

  const nextClueGiverId = game.turnOrder[game.turnIndex];

  game.turnsPlayed[nextClueGiverId] =
    (game.turnsPlayed[nextClueGiverId] ?? 0) + 1;

  game.currentWord = chooseWord(game.currentWord);
  game.guessedById = null;
  game.phase = "clue";
  game.deadline = Date.now() + WORD_TRAP_TURN_DURATION_MS;

  return {
    success: true,
    game,
  };
}

export function getWordTrapPublicState(
  game: WordTrapGameState
) {
  return {
    phase: game.phase,
    clueGiverId: game.turnOrder[game.turnIndex],
    turnNumber: game.turnIndex + 1,
    totalTurns: game.turnOrder.length,
    deadline: game.deadline,
    answer:
      game.phase === "turn-results"
        ? game.currentWord
        : null,
    guessedById: game.guessedById,
    scores: { ...game.scores },
  };
}

export function getWordTrapPrivateState(
  game: WordTrapGameState,
  playerId: string
) {
  const isClueGiver =
    game.turnOrder[game.turnIndex] === playerId;

  return {
    isClueGiver,
    secretWord:
      isClueGiver && game.phase === "clue"
        ? game.currentWord
        : null,
  };
}

export function getWordTrapLeaderboard(
  game: WordTrapGameState
): WordTrapLeaderboardEntry[] {
  return [...game.playerIds]
    .sort((a, b) => {
      return (
        (game.scores[b] ?? 0) -
        (game.scores[a] ?? 0)
      );
    })
    .map((playerId, index) => ({
      playerId,
      score: game.scores[playerId] ?? 0,
      placement: index + 1,
    }));
}

export function resetWordTrapGame(
  room: Room
): void {
  wordTrapGames.delete(room.code);
}

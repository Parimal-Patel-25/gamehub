import type { GameInfo } from "./types";

export const games: Record<string, GameInfo> = {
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
  "wild-rush": {
    id: "wild-rush",
    name: "Wild Rush",
    minPlayers: 3,
    maxPlayers: 8,
  },
  "draw-guess": {
    id: "draw-guess",
    name: "Draw & Guess",
    minPlayers: 3,
    maxPlayers: 8,
  },
};

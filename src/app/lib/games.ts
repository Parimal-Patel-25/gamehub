
export type GameMode = {
  id: string;
  name: string;
  description: string;
};

export type Game = {
  id: string;
  name: string;
  description: string;
  category: string;
  minPlayers: number;
  maxPlayers: number;
  modes: GameMode[];
  status: "available" | "coming-soon";
  image: string;
};

export const games: Game[] = [
  {
    id: "impostor",
    name: "Impostor",
    description:
      "Everyone receives the same secret word except one player. Give clues, identify suspicious answers, and vote out the impostor.",
    category: "Social Deduction",
    minPlayers: 3,
    maxPlayers: 8,
    modes: [],
    status: "available",
    image: "/images/games/impostor.webp",
  },
  {
    id: "trivia-blitz",
    name: "Trivia Blitz",
    description:
      "Compete against your friends in a fast-paced trivia game. Answer questions, earn points, and claim the top spot.",
    category: "Trivia",
    minPlayers: 2,
    maxPlayers: 8,
    modes: [],
    status: "available",
    image: "/images/games/trivia-blitz.webp",
  },
  {
    id: "word-trap",
    name: "Word Trap",
    description:
      "Get your friends to guess a secret word without saying any of its forbidden words.",
    category: "Word Game",
    minPlayers: 3,
    maxPlayers: 8,
    modes: [
      {
        id: "teams",
        name: "Team Mode",
        description:
          "Split into teams, take turns giving clues, and earn points together.",
      },
      {
        id: "individual",
        name: "Individual Mode",
        description:
          "Take turns giving clues while everyone competes for their own points.",
      },
    ],
    status: "available",
    image: "/images/games/word-trap.webp",
  },
  {
    id: "wild-rush",
    name: "Wild Rush",
    description:
      "A fast-paced multiplayer card game. Match colors and numbers, unleash powerful action cards, and be the first to empty your hand.",
    category: "Card Game",
    minPlayers: 3,
    maxPlayers: 8,
    modes: [],
    status: "available",
    image: "/images/games/wild-rush.webp",
  },
  {
    id: "draw-guess",
    name: "Draw & Guess",
    description:
      "Draw secret words, interpret your friends' sketches, and see how each drawing changes along the way.",
    category: "Drawing Game",
    minPlayers: 3,
    maxPlayers: 8,
    modes: [
      {
        id: "classic",
        name: "Classic Draw & Guess",
        description:
          "Take turns drawing while everyone else guesses. First correct guess earns a point.",
      },
      {
        id: "draw-pass",
        name: "Draw & Pass",
        description:
          "Pass drawings and guesses around the group. Requires 4, 6, or 8 players.",
      },
    ],
    status: "available",
    image: "/images/games/draw-guess.webp",
  },
];

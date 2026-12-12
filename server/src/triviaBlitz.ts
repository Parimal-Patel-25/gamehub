import * as he from "he";
import type { Room, TriviaBlitzSettings } from "./types";

export type TriviaPhase = "question" | "results" | "leaderboard";

export type TriviaQuestion = {
  category: string;
  difficulty: string;
  type: "multiple" | "boolean";
  question: string;
  correctAnswer: string;
  incorrectAnswers: string[];
  options: string[];
};

export type TriviaAnswer = {
  answer: string;
  points: number;
};

export type TriviaBlitzGameState = {
  roomCode: string;
  playerIds: string[];
  questions: TriviaQuestion[];
  currentQuestionIndex: number;
  phase: TriviaPhase;
  deadline: number;
  resultsDeadline: number;
  answers: Record<string, TriviaAnswer>;
  scores: Record<string, number>;
  createdAt: number;
};

export type TriviaPublicQuestion = {
  category: string;
  difficulty: string;
  type: "multiple" | "boolean";
  question: string;
  options: string[];
  questionNumber: number;
  totalQuestions: number;
  deadline: number;
};

export type TriviaLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

export type TriviaActionResult =
  | { success: true; game: TriviaBlitzGameState }
  | { success: false; error: string };

type OpenTDBQuestion = {
  category: string;
  type: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
};

type OpenTDBResponse = {
  response_code: number;
  results: OpenTDBQuestion[];
};

const QUESTION_COUNT = 10;
export const QUESTION_DURATION_MS = 20_000;
export const TRIVIA_RESULTS_PAUSE_MS = 5_000;

const API_URL = "https://opentdb.com/api.php";

const categoryIds: Record<number, string> = {
  9: "General Knowledge",
  10: "Books",
  11: "Film",
  12: "Music",
  14: "Television",
  15: "Video Games",
  16: "Board Games",
  17: "Science & Nature",
  18: "Computers",
  19: "Mathematics",
  20: "Mythology",
  21: "Sports",
  22: "Geography",
  23: "History",
  25: "Art",
  27: "Animals",
  28: "Vehicles",
  29: "Comics",
  31: "Japanese Anime & Manga",
};

export const triviaBlitzGames = new Map<
  string,
  TriviaBlitzGameState
>();

const preparedQuestions = new Map<string, TriviaQuestion[]>();

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function decodeHtml(value: string): string {
  return he.decode(value);
}

function normalizeQuestion(
  question: OpenTDBQuestion
): TriviaQuestion | null {
  if (
    !question.question ||
    !question.correct_answer ||
    !Array.isArray(question.incorrect_answers)
  ) {
    return null;
  }

  if (
    question.type !== "multiple" &&
    question.type !== "boolean"
  ) {
    return null;
  }

  const correctAnswer = decodeHtml(question.correct_answer);

  const incorrectAnswers = question.incorrect_answers.map(
    decodeHtml
  );

  const allAnswers = [correctAnswer, ...incorrectAnswers];

  if (
    question.type === "multiple" &&
    incorrectAnswers.length !== 3
  ) {
    return null;
  }

  if (
    question.type === "boolean" &&
    incorrectAnswers.length !== 1
  ) {
    return null;
  }

  if (allAnswers.some((answer) => !answer.trim())) {
    return null;
  }

  return {
    category: decodeHtml(question.category),
    difficulty: question.difficulty,
    type: question.type,
    question: decodeHtml(question.question),
    correctAnswer,
    incorrectAnswers,
    options: shuffle(allAnswers),
  };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchQuestions(
  settings: TriviaBlitzSettings
): Promise<TriviaQuestion[]> {
  const url = new URL(API_URL);

  url.searchParams.set("amount", String(QUESTION_COUNT));

  if (
    settings.categoryMode === "selected" &&
    settings.categoryId !== null
  ) {
    url.searchParams.set(
      "category",
      String(settings.categoryId)
    );
  }

  if (settings.difficulty !== "random") {
    url.searchParams.set(
      "difficulty",
      settings.difficulty
    );
  }

  // Leaving out the type parameter allows both
  // multiple-choice and True/False questions.

  let lastError = "Unable to retrieve questions.";

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        throw new Error(
          "The trivia service is temporarily unavailable."
        );
      }

      const data = (await response.json()) as OpenTDBResponse;

      if (data.response_code === 5) {
        lastError =
          "The trivia service is receiving too many requests.";

        if (attempt < 2) {
          await wait(5_000);
        }

        continue;
      }

      if (data.response_code === 1) {
        throw new Error(
          "There aren't enough questions for those settings. Try another category or difficulty."
        );
      }

      if (data.response_code !== 0) {
        throw new Error(
          "The trivia service returned an unexpected response."
        );
      }

      const questions = Array.isArray(data.results)
        ? data.results
            .map(normalizeQuestion)
            .filter(
              (question): question is TriviaQuestion =>
                question !== null
            )
        : [];

      if (questions.length !== QUESTION_COUNT) {
        throw new Error(
          "We couldn't retrieve 10 usable questions. Try another category or difficulty."
        );
      }

      return questions;
    } catch (error) {
      lastError =
        error instanceof Error
          ? error.message
          : "Unable to retrieve questions.";

      // Do not retry settings errors or insufficient question pools.
      if (
        lastError.includes("aren't enough") ||
        lastError.includes("couldn't retrieve 10")
      ) {
        throw error;
      }

      if (attempt < 2) {
        await wait(5_000);
      }
    }
  }

  throw new Error(
    `${lastError} Please try again in a moment.`
  );
}

export async function prepareTriviaBlitz(
  room: Room
): Promise<void> {
  const questions = await fetchQuestions(
    room.triviaBlitzSettings
  );

  preparedQuestions.set(room.code, questions);
}

export function startTriviaBlitzGame(
  room: Room
): TriviaBlitzGameState {
  const questions = preparedQuestions.get(room.code);

  if (!questions || questions.length !== QUESTION_COUNT) {
    throw new Error(
      "Trivia questions haven't been prepared. Please try again."
    );
  }

  preparedQuestions.delete(room.code);

  const playerIds = room.players.map((player) => player.id);

  const scores: Record<string, number> = {};

  for (const playerId of playerIds) {
    scores[playerId] = 0;
  }

  const game: TriviaBlitzGameState = {
    roomCode: room.code,
    playerIds,
    questions,
    currentQuestionIndex: 0,
    phase: "question",
    deadline: Date.now() + QUESTION_DURATION_MS,
    resultsDeadline: 0,
    answers: {},
    scores,
    createdAt: Date.now(),
  };

  triviaBlitzGames.set(room.code, game);

  return game;
}

export function getTriviaPublicQuestion(
  game: TriviaBlitzGameState
): TriviaPublicQuestion | null {
  if (game.phase !== "question") {
    return null;
  }

  const question = game.questions[game.currentQuestionIndex];

  if (!question) {
    return null;
  }

  return {
    category: question.category,
    difficulty: question.difficulty,
    type: question.type,
    question: question.question,
    options: [...question.options],
    questionNumber: game.currentQuestionIndex + 1,
    totalQuestions: QUESTION_COUNT,
    deadline: game.deadline,
  };
}

export function submitTriviaAnswer(
  roomCode: string,
  playerId: string,
  answer: string
): TriviaActionResult {
  const game = triviaBlitzGames.get(roomCode);

  if (!game) {
    return {
      success: false,
      error: "Game not found.",
    };
  }

  if (game.phase !== "question") {
    return {
      success: false,
      error: "This question is no longer accepting answers.",
    };
  }

  if (!game.playerIds.includes(playerId)) {
    return {
      success: false,
      error: "You are not part of this game.",
    };
  }

  if (Date.now() >= game.deadline) {
    return {
      success: false,
      error: "Time is up.",
    };
  }

  if (Object.prototype.hasOwnProperty.call(game.answers, playerId)) {
    return {
      success: false,
      error: "You have already answered.",
    };
  }

  const question = game.questions[game.currentQuestionIndex];

  if (!question.options.includes(answer)) {
    return {
      success: false,
      error: "That answer is not valid.",
    };
  }

  const isCorrect = answer === question.correctAnswer;

  let points = 0;

  if (isCorrect) {
    const remainingMs = Math.max(
      0,
      game.deadline - Date.now()
    );

    const speedBonus = Math.round(
      (remainingMs / QUESTION_DURATION_MS) * 100
    );

    points = 100 + speedBonus;
  }

  game.answers[playerId] = {
    answer,
    points,
  };

  game.scores[playerId] =
    (game.scores[playerId] ?? 0) + points;

  return {
    success: true,
    game,
  };
}

export function haveAllTriviaPlayersAnswered(
  game: TriviaBlitzGameState
): boolean {
  return game.playerIds.every(
    (playerId) =>
      Object.prototype.hasOwnProperty.call(game.answers, playerId)
  );
}

export function finishTriviaQuestion(
  roomCode: string
): TriviaActionResult {
  const game = triviaBlitzGames.get(roomCode);

  if (!game) {
    return {
      success: false,
      error: "Game not found.",
    };
  }

  if (game.phase !== "question") {
    return {
      success: false,
      error: "This question has already ended.",
    };
  }

  game.phase = "results";
  game.resultsDeadline = Date.now() + TRIVIA_RESULTS_PAUSE_MS;

  return {
    success: true,
    game,
  };
}

export function getTriviaPlayerResult(
  game: TriviaBlitzGameState,
  playerId: string
): {
  correctAnswer: string;
  pointsEarned: number;
  wasCorrect: boolean;
} | null {
  if (game.phase !== "results") {
    return null;
  }

  const question = game.questions[game.currentQuestionIndex];
  const playerAnswer = game.answers[playerId];

  if (!question || !game.playerIds.includes(playerId)) {
    return null;
  }

  return {
    correctAnswer: question.correctAnswer,
    pointsEarned: playerAnswer?.points ?? 0,
    wasCorrect:
      playerAnswer?.answer === question.correctAnswer,
  };
}

export function advanceTriviaQuestion(
  roomCode: string
): TriviaActionResult {
  const game = triviaBlitzGames.get(roomCode);

  if (!game) {
    return {
      success: false,
      error: "Game not found.",
    };
  }

  if (game.phase !== "results") {
    return {
      success: false,
      error: "The current question hasn't finished.",
    };
  }

  if (Date.now() < game.resultsDeadline) {
    return {
      success: false,
      error: "The results pause hasn't finished yet.",
    };
  }

  game.currentQuestionIndex++;

  if (game.currentQuestionIndex >= QUESTION_COUNT) {
    game.phase = "leaderboard";
    game.deadline = 0;
    game.resultsDeadline = 0;

    return {
      success: true,
      game,
    };
  }

  game.phase = "question";
  game.answers = {};
  game.deadline = Date.now() + QUESTION_DURATION_MS;
  game.resultsDeadline = 0;

  return {
    success: true,
    game,
  };
}

export function getTriviaLeaderboard(
  game: TriviaBlitzGameState
): TriviaLeaderboardEntry[] {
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

export function resetTriviaBlitzGame(
  room: Room
): void {
  triviaBlitzGames.delete(room.code);
  preparedQuestions.delete(room.code);
}

export function getTriviaCategoryName(
  categoryId: number | null
): string | null {
  if (categoryId === null) {
    return null;
  }

  return categoryIds[categoryId] ?? null;
}

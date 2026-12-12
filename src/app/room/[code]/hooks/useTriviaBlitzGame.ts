
import { useEffect, useRef, useState } from "react";
import { socket } from "../../../lib/socket";

type TriviaQuestion = {
  category: string;
  difficulty: string;
  type: "multiple" | "boolean";
  question: string;
  options: string[];
  questionNumber: number;
  totalQuestions: number;
  deadline: number;
};

type TriviaLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

type TriviaGameUpdate =
  | {
      phase: "question";
      question: TriviaQuestion;
      answersSubmitted: number;
      totalPlayers: number;
    }
  | {
      phase: "results";
      questionNumber: number;
      totalQuestions: number;
      correctAnswer: string;
    }
  | {
      phase: "leaderboard";
      leaderboard: TriviaLeaderboardEntry[];
    };

type TriviaPlayerResult = {
  correctAnswer: string;
  pointsEarned: number;
  wasCorrect: boolean;
};

type TriviaPlayerState = {
  hasAnswered: boolean;
  result: TriviaPlayerResult | null;
};

type TriviaActionResponse =
  | { success: true }
  | { success: false; error: string };

export function useTriviaBlitzGame() {
  const [triviaGame, setTriviaGame] =
    useState<TriviaGameUpdate | null>(null);

  const [triviaPlayerState, setTriviaPlayerState] =
    useState<TriviaPlayerState>({
      hasAnswered: false,
      result: null,
    });

  const [submittingAnswer, setSubmittingAnswer] =
    useState(false);

  const [answerError, setAnswerError] = useState("");

  const currentQuestionNumber = useRef<number | null>(null);

  useEffect(() => {
    function handleTriviaGameUpdate(update: TriviaGameUpdate) {
      setTriviaGame(update);
      setSubmittingAnswer(false);
      setAnswerError("");

      if (update.phase === "question") {
        const isNewQuestion =
          currentQuestionNumber.current !== update.question.questionNumber;

        currentQuestionNumber.current = update.question.questionNumber;

        if (isNewQuestion) {
          setTriviaPlayerState({
            hasAnswered: false,
            result: null,
          });
        }
      }

      if (update.phase === "leaderboard") {
        // A new game can start again at question 1.
        currentQuestionNumber.current = null;
      }
    }

    function handleTriviaPlayerState(state: TriviaPlayerState) {
      setTriviaPlayerState(state);
      setSubmittingAnswer(false);

      if (state.hasAnswered) {
        setAnswerError("");
      }
    }

    socket.on("trivia-game-update", handleTriviaGameUpdate);
    socket.on("trivia-player-state", handleTriviaPlayerState);

    return () => {
      socket.off("trivia-game-update", handleTriviaGameUpdate);
      socket.off("trivia-player-state", handleTriviaPlayerState);
    };
  }, []);

  function submitTriviaAnswer(answer: string) {
    if (
      !socket.connected ||
      triviaPlayerState.hasAnswered ||
      submittingAnswer ||
      triviaGame?.phase !== "question"
    ) {
      setAnswerError(
        "You are disconnected or this question is no longer accepting answers."
      );
      return;
    }

    setAnswerError("");
    setSubmittingAnswer(true);

    socket.timeout(5000).emit(
      "submit-trivia-answer",
      { answer },
      (timeoutError: Error | null, response?: TriviaActionResponse) => {
        setSubmittingAnswer(false);

        if (timeoutError || !response) {
          setAnswerError(
            "The server did not respond. Please try again."
          );
          return;
        }

        if (!response.success) {
          setAnswerError(response.error);
          return;
        }

        setTriviaPlayerState((current) => ({
          ...current,
          hasAnswered: true,
        }));
      }
    );
  }

  return {
    triviaGame,
    triviaPlayerState,
    submittingAnswer,
    answerError,
    submitTriviaAnswer,
  };
}

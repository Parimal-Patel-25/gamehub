
import { useEffect, useRef, useState } from "react";
import { socket } from "../../../lib/socket";

type WordTrapGameUpdate =
  | {
      phase: "clue";
      clueGiverId: string;
      turnNumber: number;
      totalTurns: number;
      deadline: number;
      guessedById: null;
      scores: Record<string, number>;
    }
  | {
      phase: "turn-results";
      clueGiverId: string;
      turnNumber: number;
      totalTurns: number;
      deadline: number;
      answer: string;
      guessedById: string | null;
      scores: Record<string, number>;
    }
  | {
      phase: "leaderboard";
      leaderboard: {
        playerId: string;
        score: number;
        placement: number;
      }[];
      scores: Record<string, number>;
    };

type WordTrapPrivateState = {
  isClueGiver: boolean;
  secretWord: string | null;
};

type WordTrapActionResponse = {
  success: boolean;
  error?: string;
};

export function useWordTrapGame(playerId: string) {
  const [wordTrapGame, setWordTrapGame] =
    useState<WordTrapGameUpdate | null>(null);

  const [privateState, setPrivateState] =
    useState<WordTrapPrivateState>({
      isClueGiver: false,
      secretWord: null,
    });

  const [guess, setGuess] = useState("");
  const [submittingGuess, setSubmittingGuess] = useState(false);
  const [guessError, setGuessError] = useState("");
  const [hasGuessed, setHasGuessed] = useState(false);

  const currentTurnNumber = useRef<number | null>(null);

  useEffect(() => {
    function handleGameUpdate(update: WordTrapGameUpdate) {
      setWordTrapGame(update);
      setSubmittingGuess(false);
      setGuessError("");

      if (update.phase === "clue") {
        const isNewTurn =
          currentTurnNumber.current !== update.turnNumber;

        currentTurnNumber.current = update.turnNumber;

        if (isNewTurn) {
          setGuess("");
          setHasGuessed(false);
        }
      }

      if (update.phase === "leaderboard") {
        currentTurnNumber.current = null;
      }
    }

    function handlePrivateState(state: WordTrapPrivateState) {
      setPrivateState(state);
    }

    socket.on("word-trap-game-update", handleGameUpdate);
    socket.on("word-trap-player-state", handlePrivateState);

    return () => {
      socket.off("word-trap-game-update", handleGameUpdate);
      socket.off("word-trap-player-state", handlePrivateState);
    };
  }, []);

  function submitGuess() {
    const trimmedGuess = guess.trim();

    if (!trimmedGuess) {
      setGuessError("Enter your guess first.");
      return;
    }

    if (
      !socket.connected ||
      submittingGuess ||
      hasGuessed ||
      wordTrapGame?.phase !== "clue" ||
      wordTrapGame.clueGiverId === playerId
    ) {
      setGuessError(
        "You cannot submit a guess right now."
      );
      return;
    }

    setGuessError("");
    setSubmittingGuess(true);

    socket.timeout(5000).emit(
      "submit-word-trap-guess",
      { guess: trimmedGuess },
      (
        timeoutError: Error | null,
        response?: WordTrapActionResponse
      ) => {
        setSubmittingGuess(false);

        if (timeoutError || !response) {
          setGuessError(
            "The server did not respond. Please try again."
          );
          return;
        }

        // Clear the input after the server responds,
        // including when the guess is incorrect.
        setGuess("");

        if (!response.success) {
          setGuessError(
            response.error || "Unable to submit your guess."
          );
          return;
        }

        setHasGuessed(true);
        setGuessError("");
      }
    );
  }

  return {
    wordTrapGame,
    privateState,
    guess,
    setGuess,
    submittingGuess,
    guessError,
    hasGuessed,
    submitGuess,
  };
}

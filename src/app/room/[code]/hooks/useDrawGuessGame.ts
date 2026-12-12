
import { useEffect, useRef, useState } from "react";
import { socket } from "../../../lib/socket";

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

export type DrawGuessChainEntry = {
  playerId: string;
  type: "drawing" | "guess";
  drawing?: DrawGuessStroke[];
  guess?: string;
};

export type DrawGuessLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

export type DrawGuessBestArtistResult = {
  playerId: string;
  votes: number;
};

export type DrawGuessGameUpdate = {
  mode?: DrawGuessMode;
  phase: DrawGuessPhase;
  currentPlayerId?: string | null;
  action?: "draw" | "guess" | null;
  actionNumber?: number;
  totalActions?: number;
  deadline?: number;
  guessedById?: string | null;
  scores?: Record<string, number>;
  drawing?: DrawGuessStroke[] | null;
  answer?: string | null;
  roundNumber?: number;
  totalRounds?: number;
  votingEnabled?: boolean;
  chain?: DrawGuessChainEntry[];
  originalWord?: string;
  completedRounds?: number;
  hasVoted?: number;
  bestArtistResults?: DrawGuessBestArtistResult[];
  leaderboard?: DrawGuessLeaderboardEntry[];
};

export type DrawGuessPrivateState = {
  isCurrentPlayer: boolean;
  action: "draw" | "guess" | null;
  secretWord: string | null;
  prompt: string | null;
  drawing: DrawGuessStroke[] | null;
};

type SocketResponse = {
  success: boolean;
  error?: string;
};

export function useDrawGuessGame() {
  const [game, setGame] =
    useState<DrawGuessGameUpdate | null>(null);

  const [privateState, setPrivateState] =
    useState<DrawGuessPrivateState | null>(null);

  const [guess, setGuess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const previousTurnRef = useRef("");

  useEffect(() => {
    function handleGameUpdate(
      update: DrawGuessGameUpdate
    ) {
      const turnKey = [
        update.phase,
        update.roundNumber ?? "",
        update.actionNumber ?? "",
        update.currentPlayerId ?? "",
      ].join("-");

      if (turnKey !== previousTurnRef.current) {
        previousTurnRef.current = turnKey;
        setGuess("");
        setHasSubmitted(false);
        setError("");
        setSubmitting(false);
      }

      setGame(update);
    }

    function handlePrivateState(
      update: DrawGuessPrivateState
    ) {
      setPrivateState(update);
    }

    socket.on(
      "draw-guess-game-update",
      handleGameUpdate
    );

    socket.on(
      "draw-guess-player-state",
      handlePrivateState
    );

    return () => {
      socket.off(
        "draw-guess-game-update",
        handleGameUpdate
      );

      socket.off(
        "draw-guess-player-state",
        handlePrivateState
      );
    };
  }, []);

  function sendAction(
    eventName: string,
    payload: Record<string, unknown>,
    onSuccess?: () => void
  ) {
    if (!socket.connected || submitting || hasSubmitted) {
      return;
    }

    setError("");
    setSubmitting(true);

    socket.timeout(5000).emit(
      eventName,
      payload,
      (
        timeoutError: Error | null,
        response?: SocketResponse
      ) => {
        setSubmitting(false);

        if (timeoutError || !response) {
          setError(
            "The server did not respond. Please try again."
          );
          return;
        }

        if (!response.success) {
          setError(
            response.error ?? "Something went wrong."
          );
          return;
        }

        setHasSubmitted(true);
        onSuccess?.();
      }
    );
  }

  function updateDrawing(drawing: DrawGuessStroke[]) {
    if (!socket.connected) {
      return;
    }

    socket.emit("update-draw-guess-drawing", {
      drawing,
    });
  }

  function submitDrawing(drawing: DrawGuessStroke[]) {
    sendAction(
      "submit-draw-guess-drawing",
      { drawing }
    );
  }

  function submitGuess() {
    const trimmedGuess = guess.trim();

    if (!trimmedGuess) {
      setError("Enter your guess first.");
      return;
    }

    sendAction(
      "submit-draw-guess-guess",
      { guess: trimmedGuess },
      () => setGuess("")
    );
  }

  function submitClassicGuess() {
    const trimmedGuess = guess.trim();

    if (!trimmedGuess) {
      setError("Enter your guess first.");
      return;
    }

    sendAction(
      "submit-draw-guess-classic-guess",
      { guess: trimmedGuess },
      () => setGuess("")
    );
  }

  function voteForArtist(artistId: string) {
    sendAction(
      "submit-draw-guess-best-artist-vote",
      { artistId }
    );
  }

  return {
    game,
    privateState,

    guess,
    setGuess,

    submitting,
    error,
    hasSubmitted,

    updateDrawing,
    submitDrawing,
    submitGuess,
    submitClassicGuess,
    voteForArtist,
  };
}

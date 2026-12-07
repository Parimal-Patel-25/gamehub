
import { useEffect, useState } from "react";
import { socket } from "../../../lib/socket";
import type {
  ImpostorPrivateInfo,
  ImpostorGameUpdate,
} from "../types/games";

type ImpostorActionResponse =
  | { success: true }
  | { success: false; error: string };

type ImpostorPlayerState = {
  hasVoted: boolean;
};

export function useImpostorGame(isHost: boolean) {
  const [impostorInfo, setImpostorInfo] =
    useState<ImpostorPrivateInfo | null>(null);

  const [impostorGame, setImpostorGame] =
    useState<ImpostorGameUpdate | null>(null);

  const [hasVoted, setHasVoted] = useState(false);

  const [startingImpostorVoting, setStartingImpostorVoting] =
    useState(false);
  const [startVotingError, setStartVotingError] = useState("");

  const [submittingVote, setSubmittingVote] = useState(false);
  const [voteError, setVoteError] = useState("");

  useEffect(() => {
    function handleImpostorPrivateInfo(info: ImpostorPrivateInfo) {
      setImpostorInfo(info);
    }

    function handleImpostorGameUpdate(update: ImpostorGameUpdate) {
      setImpostorGame(update);
      setStartVotingError("");
      setStartingImpostorVoting(false);
      setVoteError("");
      setSubmittingVote(false);
    }

    function handleImpostorPlayerState(state: ImpostorPlayerState) {
      setHasVoted(state.hasVoted);
      setSubmittingVote(false);

      if (state.hasVoted) {
        setVoteError("");
      }
    }

    socket.on("impostor-private-info", handleImpostorPrivateInfo);
    socket.on("impostor-game-update", handleImpostorGameUpdate);
    socket.on("impostor-player-state", handleImpostorPlayerState);

    return () => {
      socket.off("impostor-private-info", handleImpostorPrivateInfo);
      socket.off("impostor-game-update", handleImpostorGameUpdate);
      socket.off("impostor-player-state", handleImpostorPlayerState);
    };
  }, []);

  function startImpostorVoting() {
    if (
      !socket.connected ||
      !isHost ||
      startingImpostorVoting ||
      impostorGame?.phase !== "clues"
    ) {
      return;
    }

    setStartVotingError("");
    setStartingImpostorVoting(true);

    socket.timeout(5000).emit(
      "start-impostor-voting",
      (timeoutError: Error | null, response?: ImpostorActionResponse) => {
        setStartingImpostorVoting(false);

        if (timeoutError || !response) {
          setStartVotingError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setStartVotingError(response.error);
        }
      }
    );
  }

  function submitImpostorVote(targetPlayerId: string) {
    if (
      !socket.connected ||
      hasVoted ||
      submittingVote ||
      impostorGame?.phase !== "voting"
    ) {
      setVoteError("You are disconnected or voting is not available.");
      return;
    }

    setVoteError("");
    setSubmittingVote(true);

    socket.timeout(5000).emit(
      "submit-impostor-vote",
      { targetPlayerId },
      (timeoutError: Error | null, response?: ImpostorActionResponse) => {
        setSubmittingVote(false);

        if (timeoutError || !response) {
          setVoteError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setVoteError(response.error);
        } else {
          setHasVoted(true);
        }
      }
    );
  }

  return {
    impostorInfo,
    impostorGame,
    hasVoted,
    startingImpostorVoting,
    startVotingError,
    submittingVote,
    voteError,
    startImpostorVoting,
    submitImpostorVote,
  };
}

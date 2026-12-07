
import { useEffect, useState } from "react";
import { socket } from "../../../lib/socket";
import type {
  WildRushActionResponse,
  WildRushCard,
  WildRushGameUpdate,
  WildRushPlayerState,
  WildRushPrivateInfo,
  CardColor,
} from "../types/games";

export function useWildRushGame() {
  const [wildRushGame, setWildRushGame] =
    useState<WildRushGameUpdate | null>(null);

  const [wildRushHand, setWildRushHand] =
    useState<WildRushCard[]>([]);

  const [wildRushPlayerState, setWildRushPlayerState] =
    useState<WildRushPlayerState>({
      isYourTurn: false,
      isPendingTarget: false,
    });

  const [wildRushError, setWildRushError] = useState("");
  const [wildRushActionPending, setWildRushActionPending] =
    useState(false);

  useEffect(() => {
    function handleGameUpdate(update: WildRushGameUpdate) {
      setWildRushGame(update);
      setWildRushError("");
      setWildRushActionPending(false);
    }

    function handlePrivateInfo(info: WildRushPrivateInfo) {
      setWildRushHand(info.hand);
    }

    function handlePlayerState(state: WildRushPlayerState) {
      setWildRushPlayerState(state);
    }

    socket.on("wild-rush-game-update", handleGameUpdate);
    socket.on("wild-rush-private-info", handlePrivateInfo);
    socket.on("wild-rush-player-state", handlePlayerState);

    return () => {
      socket.off("wild-rush-game-update", handleGameUpdate);
      socket.off("wild-rush-private-info", handlePrivateInfo);
      socket.off("wild-rush-player-state", handlePlayerState);
    };
  }, []);

  function handleActionResponse(
    timeoutError: Error | null,
    response?: WildRushActionResponse
  ) {
    setWildRushActionPending(false);

    if (timeoutError || !response) {
      setWildRushError("The server did not respond. Please try again.");
      return;
    }

    if (!response.success) {
      setWildRushError(response.error);
      return;
    }

    setWildRushError("");
  }

  function playWildRushCard(
    cardId: string,
    options?: {
      chosenColor?: CardColor;
      targetPlayerId?: string;
    }
  ) {
    if (!socket.connected || wildRushActionPending) {
      setWildRushError("You are disconnected or an action is already processing.");
      return;
    }

    setWildRushError("");
    setWildRushActionPending(true);

    socket.timeout(5000).emit(
      "wild-rush-play-card",
      {
        cardId,
        chosenColor: options?.chosenColor,
        targetPlayerId: options?.targetPlayerId,
      },
      handleActionResponse
    );
  }

  function drawWildRushCard() {
    if (!socket.connected || wildRushActionPending) {
      setWildRushError("You are disconnected or an action is already processing.");
      return;
    }

    setWildRushError("");
    setWildRushActionPending(true);

    socket.timeout(5000).emit(
      "wild-rush-draw-card",
      handleActionResponse
    );
  }

  function respondToWildRushAction(response: "accept" | "counter") {
    if (!socket.connected || wildRushActionPending) {
      setWildRushError("You are disconnected or an action is already processing.");
      return;
    }

    setWildRushError("");
    setWildRushActionPending(true);

    socket.timeout(5000).emit(
      "wild-rush-respond-action",
      { response },
      handleActionResponse
    );
  }

  return {
    wildRushGame,
    wildRushHand,
    wildRushPlayerState,
    wildRushError,
    wildRushActionPending,
    playWildRushCard,
    drawWildRushCard,
    respondToWildRushAction,
  };
}

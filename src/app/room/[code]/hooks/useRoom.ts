
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "../../../lib/socket";
import { games } from "../../../lib/games";
import { useImpostorGame } from "./useImpostorGame";
import { useWildRushGame } from "./useWildRushGame";
import type { Player } from "../types/games";

type TriviaBlitzSettings = {
  categoryMode: "random" | "selected";
  categoryId: number | null;
  difficulty: "easy" | "medium" | "hard" | "random";
};

type Room = {
  code: string;
  hostId: string;
  players: Player[];
  playerLimit: number;
  isPrivate: boolean;
  createdAt: number;
  hasStarted: boolean;
  selectedGameId: string | null;
  triviaBlitzSettings: TriviaBlitzSettings;
};

type RoomResponse =
  | { success: true; room: Room; playerId: string }
  | { success: false; error: string };

type StartGameResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

type SelectGameResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

type LeaveRoomResponse =
  | { success: true }
  | { success: false; error: string };

type GameFlowResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

type TriviaSettingsResponse =
  | { success: true }
  | { success: false; error: string };

export function useRoom(code: string) {
  const router = useRouter();

  const [room, setRoom] = useState<Room | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState("");
  const [selectingGame, setSelectingGame] = useState(false);
  const [selectGameError, setSelectGameError] = useState("");

  const [restartingGame, setRestartingGame] = useState(false);
  const [restartGameError, setRestartGameError] = useState("");
  const [returningToLobby, setReturningToLobby] = useState(false);
  const [returnToLobbyError, setReturnToLobbyError] = useState("");

  const [updatingTriviaSettings, setUpdatingTriviaSettings] =
    useState(false);
  const [triviaSettingsError, setTriviaSettingsError] = useState("");

  const isHost = room?.hostId === playerId;

  const impostorGameState = useImpostorGame(isHost);
  const wildRushGameState = useWildRushGame();

  useEffect(() => {
    const savedPlayerId = localStorage.getItem("gamebase-player-id");
    const savedRoomCode = localStorage.getItem("gamebase-room-code");

    if (!savedPlayerId || savedRoomCode !== code) {
      router.replace(`/join?code=${code}`);
      return;
    }

    setPlayerId(savedPlayerId);

    function handleRoomUpdated(updatedRoom: Room) {
      if (updatedRoom.code === code) {
        setRoom(updatedRoom);

        if (updatedRoom.hasStarted) {
          setStarting(false);
          setStartError("");
          setSelectingGame(false);
          setSelectGameError("");
          setRestartingGame(false);
          setRestartGameError("");
          setUpdatingTriviaSettings(false);
          setTriviaSettingsError("");
        } else {
          setReturningToLobby(false);
          setReturnToLobbyError("");
        }
      }
    }

    function handleConnect() {
      setError("");

      socket.timeout(5000).emit(
        "reconnect-room",
        {
          code,
          playerId: savedPlayerId,
        },
        (timeoutError: Error | null, response?: RoomResponse) => {
          if (timeoutError || !response) {
            setError("Unable to reconnect to the room. Please try again.");
            setLoading(false);
            return;
          }

          if (!response.success) {
            setError(response.error);
            setLoading(false);
            return;
          }

          setRoom(response.room);
          setLoading(false);
          setError("");

          if (response.room.hasStarted) {
            socket.emit("request-game-private-info");
          }
        }
      );
    }

    function handleConnectError() {
      if (!room) {
        setError("Unable to connect to the server. Please try again.");
        setLoading(false);
      }
    }

    socket.on("room-updated", handleRoomUpdated);
    socket.on("connect", handleConnect);
    socket.on("connect_error", handleConnectError);

    if (socket.connected) {
      handleConnect();
    } else {
      socket.connect();
    }

    return () => {
      socket.off("room-updated", handleRoomUpdated);
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);
    };
  }, [code]);

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/room/${code}`
      );
      setCopied(true);
    } catch {
      setCopied(false);
      alert("Unable to copy the invite link. Please copy it from your browser.");
    }
  }

  function leaveRoom() {
    if (!socket.connected || leaving) {
      setLeaveError(
        "Unable to leave because you're disconnected from the server."
      );
      return;
    }

    setLeaving(true);
    setLeaveError("");

    socket.timeout(5000).emit(
      "leave-room",
      (timeoutError: Error | null, response?: LeaveRoomResponse) => {
        setLeaving(false);

        if (timeoutError || !response) {
          setLeaveError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setLeaveError(response.error);
          return;
        }

        localStorage.removeItem("gamebase-player-id");
        localStorage.removeItem("gamebase-room-code");

        router.push("/");
      }
    );
  }

  const currentPlayer = room?.players.find(
    (player) => player.id === playerId
  );

  const selectedGame = games.find(
    (game) => game.id === room?.selectedGameId
  );

  const everyoneReady = room
    ? room.players.every(
        (player) => player.isReady && player.isConnected
      )
    : false;

  const enoughPlayers =
    selectedGame && room
      ? room.players.length >= selectedGame.minPlayers &&
        room.players.length <= selectedGame.maxPlayers
      : false;

  function toggleReady() {
    if (
      !socket.connected ||
      !currentPlayer ||
      !currentPlayer.isConnected ||
      !room ||
      room.hasStarted
    ) {
      return;
    }

    socket.emit("set-ready", {
      isReady: !currentPlayer.isReady,
    });
  }

  function selectGame(gameId: string) {
    if (
      !socket.connected ||
      !isHost ||
      !room ||
      room.hasStarted ||
      selectingGame
    ) {
      return;
    }

    setSelectGameError("");
    setSelectingGame(true);

    socket.timeout(5000).emit(
      "select-game",
      { gameId },
      (timeoutError: Error | null, response?: SelectGameResponse) => {
        setSelectingGame(false);

        if (timeoutError || !response) {
          setSelectGameError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setSelectGameError(response.error);
          return;
        }

        setRoom(response.room);
      }
    );
  }

  function updateTriviaSettings(settings: TriviaBlitzSettings) {
    if (
      !socket.connected ||
      !isHost ||
      !room ||
      room.hasStarted ||
      room.selectedGameId !== "trivia-blitz" ||
      updatingTriviaSettings
    ) {
      return;
    }

    setTriviaSettingsError("");
    setUpdatingTriviaSettings(true);

    socket.timeout(5000).emit(
      "update-trivia-settings",
      settings,
      (timeoutError: Error | null, response?: TriviaSettingsResponse) => {
        setUpdatingTriviaSettings(false);

        if (timeoutError || !response) {
          setTriviaSettingsError(
            "The server did not respond. Please try again."
          );
          return;
        }

        if (!response.success) {
          setTriviaSettingsError(response.error);
        }
      }
    );
  }

  function startGame() {
    if (
      !socket.connected ||
      !isHost ||
      !everyoneReady ||
      !enoughPlayers ||
      !selectedGame ||
      !room ||
      room.hasStarted
    ) {
      return;
    }

    setStartError("");
    setStarting(true);

    socket.timeout(65_000).emit(
      "start-game",
      (timeoutError: Error | null, response?: StartGameResponse) => {
        setStarting(false);

        if (timeoutError || !response) {
          setStartError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setStartError(response.error);
          return;
        }

        setRoom(response.room);
      }
    );
  }

  function restartGame() {
    if (
      !socket.connected ||
      !isHost ||
      !room?.hasStarted ||
      restartingGame ||
      returningToLobby
    ) {
      return;
    }

    setRestartGameError("");
    setRestartingGame(true);

    socket.timeout(5000).emit(
      "restart-game",
      (timeoutError: Error | null, response?: GameFlowResponse) => {
        setRestartingGame(false);

        if (timeoutError || !response) {
          setRestartGameError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setRestartGameError(response.error);
          return;
        }

        setRoom(response.room);
      }
    );
  }

  function returnToLobby() {
    if (
      !socket.connected ||
      !isHost ||
      !room?.hasStarted ||
      restartingGame ||
      returningToLobby
    ) {
      return;
    }

    setReturnToLobbyError("");
    setReturningToLobby(true);

    socket.timeout(5000).emit(
      "return-to-lobby",
      (timeoutError: Error | null, response?: GameFlowResponse) => {
        setReturningToLobby(false);

        if (timeoutError || !response) {
          setReturnToLobbyError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setReturnToLobbyError(response.error);
          return;
        }

        setRoom(response.room);
      }
    );
  }

  return {
    room,
    playerId,
    loading,
    error,
    copied,
    startError,
    starting,
    leaving,
    leaveError,
    selectingGame,
    selectGameError,
    restartingGame,
    restartGameError,
    returningToLobby,
    returnToLobbyError,
    updatingTriviaSettings,
    triviaSettingsError,
    isHost,
    currentPlayer,
    selectedGame,
    everyoneReady,
    enoughPlayers,
    ...impostorGameState,
    ...wildRushGameState,
    copyInviteLink,
    leaveRoom,
    toggleReady,
    selectGame,
    updateTriviaSettings,
    startGame,
    restartGame,
    returnToLobby,
  };
}

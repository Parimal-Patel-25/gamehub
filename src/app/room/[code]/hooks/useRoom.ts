
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "../../../lib/socket";
import { games } from "../../../lib/games";
import { useImpostorGame } from "./useImpostorGame";
import type { Player } from "../types/games";

type Room = {
  code: string;
  hostId: string;
  players: Player[];
  playerLimit: number;
  isPrivate: boolean;
  createdAt: number;
  hasStarted: boolean;
  selectedGameId: string | null;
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

  const isHost = room?.hostId === playerId;

  const impostorGameState = useImpostorGame(isHost);

  useEffect(() => {
    const savedPlayerId = sessionStorage.getItem("gamebase-player-id");
    const savedRoomCode = sessionStorage.getItem("gamebase-room-code");

    if (!savedPlayerId || savedRoomCode !== code) {
      setError(
        "Your room session could not be found. Please create or join a room again."
      );
      setLoading(false);
      return;
    }

    setPlayerId(savedPlayerId);

    let hasRequestedRoom = false;

    function handleRoomUpdated(updatedRoom: Room) {
      if (updatedRoom.code === code) {
        setRoom(updatedRoom);

        if (updatedRoom.hasStarted) {
          setStarting(false);
          setStartError("");
          setSelectingGame(false);
          setSelectGameError("");
        }
      }
    }

    function handleConnect() {
      if (hasRequestedRoom) return;

      hasRequestedRoom = true;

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

          if (response.room.hasStarted) {
            socket.emit("request-game-private-info");
          }
        }
      );
    }

    function handleConnectError() {
      setError("Unable to connect to the server. Please try again.");
      setLoading(false);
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

        sessionStorage.removeItem("gamebase-player-id");
        sessionStorage.removeItem("gamebase-room-code");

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

    socket.timeout(5000).emit(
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
    isHost,
    currentPlayer,
    selectedGame,
    everyoneReady,
    enoughPlayers,
    ...impostorGameState,
    copyInviteLink,
    leaveRoom,
    toggleReady,
    selectGame,
    startGame,
  };
}


"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { socket } from "../../lib/socket";

type Player = {
  id: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
};

type Room = {
  code: string;
  hostId: string;
  players: Player[];
  playerLimit: number;
  isPrivate: boolean;
  createdAt: number;
  hasStarted: boolean;
};

type RoomResponse =
  | {
      success: true;
      room: Room;
      playerId: string;
    }
  | {
      success: false;
      error: string;
    };

type StartGameResponse =
  | {
      success: true;
      room: Room;
    }
  | {
      success: false;
      error: string;
    };

type LeaveRoomResponse =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

export default function RoomLobbyPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = params.code.toUpperCase();

  const [room, setRoom] = useState<Room | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState("");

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
      setLeaveError("Unable to leave because you're disconnected from the server.");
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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-muted">Loading room...</p>
      </main>
    );
  }

  if (!room || error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div className="w-full max-w-md text-center">
          <p className="text-5xl">🎮</p>
          <h1 className="mt-6 text-3xl font-bold">Unable to load room</h1>
          <p className="mt-3 leading-7 text-muted">
            {error || "This room may no longer be available."}
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex rounded-xl bg-accent-secondary px-6 py-3 font-semibold text-background transition hover:brightness-110"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const isHost = room.hostId === playerId;

  const currentPlayer = room.players.find(
    (player) => player.id === playerId
  );

  const everyoneReady =
    room.players.length >= 3 &&
    room.players.every((player) => player.isReady && player.isConnected);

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

  function startGame() {
    if (
      !socket.connected ||
      !isHost ||
      !everyoneReady ||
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

  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={leaveRoom}
          disabled={leaving}
          className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">←</span>
          {leaving ? "Leaving room..." : "Leave room"}
        </button>

        {leaveError && (
          <p className="mt-3 text-sm text-red-400">{leaveError}</p>
        )}

        <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-secondary">
              Gamebase lobby
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              {room.hasStarted ? "Game starting..." : "Your room is ready."}
            </h1>
            <p className="mt-3 text-muted">
              {room.hasStarted
                ? "Everyone is ready. Get ready to play!"
                : "Invite your friends and get the game night started."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-surface px-6 py-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              Room code
            </p>
            <p className="mt-1 text-3xl font-bold tracking-[0.2em] text-accent-secondary">
              {room.code}
            </p>
          </div>
        </div>

        <section className="mt-10 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Invite your friends</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Share this link with anyone you'd like to invite.
              </p>
            </div>

            <button
              type="button"
              onClick={copyInviteLink}
              className="rounded-xl bg-accent-secondary px-5 py-3 font-semibold text-background transition hover:brightness-110"
            >
              {copied ? "Link copied!" : "Copy invite link"}
            </button>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Players</h2>
              <p className="mt-1 text-sm text-muted">
                {room.players.length} of {room.playerLimit} players
              </p>
            </div>

            <span className="w-fit rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent-secondary">
              Private room
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {room.players.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between rounded-2xl bg-surface-secondary p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/20 text-lg">
                    {player.nickname.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <p className="font-medium">
                      {player.nickname}
                      {player.id === playerId ? " (You)" : ""}
                    </p>
                    {player.isHost && (
                      <p className="mt-1 text-xs text-accent-secondary">
                        Host
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <p
                    className={`text-sm font-semibold ${
                      player.isReady ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {player.isReady ? "Ready" : "Unready"}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      player.isConnected ? "text-muted" : "text-red-400"
                    }`}
                  >
                    {player.isConnected ? "Connected" : "Disconnected"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {currentPlayer && (
            <div className="mt-6">
              <button
                type="button"
                onClick={toggleReady}
                disabled={
                  !currentPlayer.isConnected ||
                  !socket.connected ||
                  room.hasStarted
                }
                className={`w-full rounded-xl px-6 py-4 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${
                  currentPlayer.isReady ? "bg-red-600" : "bg-green-600"
                }`}
              >
                {currentPlayer.isReady ? "Unready" : "Ready"}
              </button>
            </div>
          )}

          {isHost && !room.hasStarted && (
            <div className="mt-4">
              <button
                type="button"
                onClick={startGame}
                disabled={!everyoneReady || !socket.connected || starting}
                className="w-full rounded-xl bg-accent-secondary px-6 py-4 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {starting ? "Starting..." : "Start Game"}
              </button>

              <p className="mt-3 text-center text-sm text-muted">
                {room.players.length < 3
                  ? "At least 3 players are needed to start."
                  : !everyoneReady
                    ? "Waiting for everyone to be connected and ready."
                    : "Everyone is ready. Start the game when you're ready!"}
              </p>

              {startError && (
                <p className="mt-3 text-center text-sm text-red-400">
                  {startError}
                </p>
              )}
            </div>
          )}

          {room.hasStarted && (
            <div className="mt-6 rounded-2xl border border-green-500/30 bg-green-500/10 p-5 text-center">
              <p className="text-lg font-semibold text-green-400">
                Game starting...
              </p>
              <p className="mt-2 text-sm text-muted">
                Everyone is ready. Your game will begin here once a game is selected.
              </p>
            </div>
          )}

          {!isHost && !room.hasStarted && (
            <div className="mt-8 rounded-2xl border border-white/10 bg-surface-secondary p-5">
              <p className="font-medium">Waiting for the host</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                The host will start the game when everyone is ready.
              </p>
            </div>
          )}

          {isHost && !room.hasStarted && (
            <div className="mt-8 rounded-2xl border border-white/10 bg-surface-secondary p-5">
              <p className="font-medium">You're the host</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Once everyone is ready, you can start the game.
              </p>
            </div>
          )}
        </section>

        <p className="mt-8 text-center text-sm text-muted">
          Your games. Your people. One place.
        </p>
      </div>
    </main>
  );
}

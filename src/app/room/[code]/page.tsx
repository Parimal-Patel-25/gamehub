
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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

export default function RoomLobbyPage() {
  const params = useParams<{ code: string }>();
  const code = params.code.toUpperCase();

  const [room, setRoom] = useState<Room | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-muted">Reconnecting to room...</p>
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

  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
        >
          <span aria-hidden="true">←</span>
          Leave room
        </Link>

        <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-secondary">
              Gamebase lobby
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Your room is ready.
            </h1>
            <p className="mt-3 text-muted">
              Invite your friends and get the game night started.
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

                <span className="text-sm text-muted">
                  {player.isReady ? "Ready" : "Not ready"}
                  {!player.isConnected ? " · Disconnected" : ""}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-white/10 bg-surface-secondary p-5">
            <p className="font-medium">
              {isHost ? "You're the host" : "Waiting for the host"}
            </p>
            <p className="mt-2 text-sm leading-6 text-muted">
              {isHost
                ? "Once your friends join, you'll be able to start a game."
                : "The host will start the game when everyone is ready."}
            </p>
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-muted">
          Your games. Your people. One place.
        </p>
      </div>
    </main>
  );
}

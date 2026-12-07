
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { socket } from "../lib/socket";

function JoinRoomForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    const invitedCode = searchParams.get("code");

    if (invitedCode) {
      setRoomCode(
        invitedCode
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 6)
      );
    }
  }, [searchParams]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedNickname = nickname.trim();
    const normalizedCode = roomCode.trim().toUpperCase();

    if (!trimmedNickname || !normalizedCode) {
      setError("Please enter your nickname and room code.");
      return;
    }

    if (trimmedNickname.length > 20) {
      setError("Nicknames must be 20 characters or fewer.");
      return;
    }

    if (normalizedCode.length !== 6) {
      setError("Room codes must be 6 characters long.");
      return;
    }

    const savedPlayerId = localStorage.getItem("gamebase-player-id");
    const savedRoomCode = localStorage.getItem("gamebase-room-code");

    if (savedPlayerId && savedRoomCode === normalizedCode) {
      router.push(`/room/${normalizedCode}`);
      return;
    }

    setIsJoining(true);

    if (!socket.connected) {
      socket.connect();
    }

    socket.timeout(5000).emit(
      "join-room",
      {
        code: normalizedCode,
        nickname: trimmedNickname,
      },
      (
        timeoutError: Error | null,
        response?: {
          success: boolean;
          room?: { code: string };
          playerId?: string;
          error?: string;
        }
      ) => {
        setIsJoining(false);

        if (timeoutError || !response) {
          setError("Could not connect to the server. Please try again.");
          return;
        }

        if (!response.success || !response.room || !response.playerId) {
          setError(response.error || "Unable to join this room.");
          return;
        }

        localStorage.setItem("gamebase-player-id", response.playerId);
        localStorage.setItem("gamebase-room-code", response.room.code);

        router.push(`/room/${response.room.code}`);
      }
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
        >
          <span aria-hidden="true">←</span>
          Back to home
        </Link>

        <div className="mt-16">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-secondary">
            Your friends are waiting
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Join a room
          </h1>

          <p className="mt-4 max-w-lg text-base leading-7 text-muted">
            Enter your nickname and the room code your friend shared with you.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-10 space-y-8 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8"
        >
          <div>
            <label
              htmlFor="nickname"
              className="mb-3 block text-sm font-medium"
            >
              Your nickname
            </label>

            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="Enter your nickname"
              maxLength={20}
              required
              className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-foreground outline-none transition placeholder:text-muted/60 focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="roomCode"
              className="mb-3 block text-sm font-medium"
            >
              Room code
            </label>

            <input
              id="roomCode"
              type="text"
              value={roomCode}
              onChange={(event) =>
                setRoomCode(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 6)
                )
              }
              placeholder="e.g. A7K9PX"
              maxLength={6}
              required
              className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 font-mono text-lg tracking-[0.2em] text-foreground uppercase outline-none transition placeholder:text-muted/60 focus:border-accent"
            />

            <p className="mt-2 text-xs text-muted">
              Your room code was filled in automatically if you opened an invite link.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm leading-6 text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!nickname.trim() || roomCode.length !== 6 || isJoining}
            className="w-full rounded-xl bg-accent-secondary px-6 py-4 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isJoining ? "Joining..." : "Join room"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Your games. Your people. One place.
        </p>
      </div>
    </main>
  );
}

export default function JoinRoomPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
          <p className="text-muted">Loading...</p>
        </main>
      }
    >
      <JoinRoomForm />
    </Suspense>
  );
}

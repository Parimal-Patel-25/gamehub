
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { socket } from "../lib/socket";

type CreateRoomResponse =
  | {
      success: true;
      room: {
        code: string;
      };
      playerId: string;
    }
  | {
      success: false;
      error: string;
    };

export default function CreateRoomPage() {
  const router = useRouter();

  const [nickname, setNickname] = useState("");
  const [playerLimit, setPlayerLimit] = useState("8");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedNickname = nickname.trim();

    if (!trimmedNickname || isCreating) {
      return;
    }

    setIsCreating(true);
    setError("");

    socket.connect();

    socket.timeout(5000).emit(
      "create-room",
      {
        nickname: trimmedNickname,
        playerLimit: Number(playerLimit),
      },
      (timeoutError: Error | null, response: CreateRoomResponse) => {
        setIsCreating(false);

        if (timeoutError) {
          setError(
            "Unable to reach the Gamebase server. Please try again."
          );
          return;
        }

        if (!response.success) {
          setError(response.error);
          return;
        }

        sessionStorage.setItem("gamebase-player-id", response.playerId);
        sessionStorage.setItem("gamebase-room-code", response.room.code);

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
            Game night starts here
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Create a room
          </h1>

          <p className="mt-4 max-w-lg text-base leading-7 text-muted">
            Set up your room, invite your friends, and get ready to play.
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
              disabled={isCreating}
              className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-foreground outline-none transition placeholder:text-muted/60 focus:border-accent"
            />

            <p className="mt-2 text-xs text-muted">
              This is how your friends will see you in the room.
            </p>
          </div>

          <div>
            <label
              htmlFor="playerLimit"
              className="mb-3 block text-sm font-medium"
            >
              Maximum players
            </label>

            <select
              id="playerLimit"
              value={playerLimit}
              onChange={(event) => setPlayerLimit(event.target.value)}
              disabled={isCreating}
              className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-foreground outline-none transition focus:border-accent"
            >
              {[3, 4, 5, 6, 7, 8].map((count) => (
                <option key={count} value={count}>
                  {count} players
                </option>
              ))}
            </select>

            <p className="mt-2 text-xs text-muted">
              You can have between 3 and 8 players in a room.
            </p>
          </div>

          <div className="rounded-2xl border border-accent/20 bg-surface-secondary p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-xl" aria-hidden="true">
                🔒
              </span>

              <div>
                <p className="font-semibold">Private room</p>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Only people with your room invite link or room code will be
                  able to join.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!nickname.trim() || isCreating}
            className="w-full rounded-xl bg-accent-secondary px-6 py-4 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCreating ? "Creating room..." : "Create private room"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Your games. Your people. One place.
        </p>
      </div>
    </main>
  );
}

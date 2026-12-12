
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { socket } from "../lib/socket";
import { games } from "../lib/games";

type CreateRoomResponse =
  | { success: true; room: { code: string }; playerId: string }
  | { success: false; error: string };

const nicknameStorageKey = "gamebase-session-nickname";
const selectedGameStorageKey = "gamebase-selected-game";

const gameArtwork: Record<
  string,
  { icon: string; background: string; accent: string; detail: string }
> = {
  impostor: {
    icon: "🕵️",
    background: "from-[#40344B] to-[#211E27]",
    accent: "#C5A9D8",
    detail: "SOCIAL DEDUCTION",
  },
  "trivia-blitz": {
    icon: "🧠",
    background: "from-[#594630] to-[#27211E]",
    accent: "#E4B77F",
    detail: "TRIVIA",
  },
  "word-trap": {
    icon: "💬",
    background: "from-[#514052] to-[#252129]",
    accent: "#D0B49A",
    detail: "WORD GAME",
  },
  "wild-rush": {
    icon: "🃏",
    background: "from-[#3D5148] to-[#202725]",
    accent: "#A8C5A9",
    detail: "CARD GAME",
  },
};

export default function CreateRoomPage() {
  const router = useRouter();

  const [nickname, setNickname] = useState("");
  const [playerLimit, setPlayerLimit] = useState("8");
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedNickname = sessionStorage.getItem(nicknameStorageKey);

    if (savedNickname) {
      setNickname(savedNickname);
    }

    const params = new URLSearchParams(window.location.search);
    const requestedGameId = params.get("game");

    const requestedGame = games.find(
      (game) =>
        game.id === requestedGameId && game.status === "available"
    );

    if (requestedGame) {
      setSelectedGameId(requestedGame.id);
      sessionStorage.setItem(selectedGameStorageKey, requestedGame.id);
    } else {
      setSelectedGameId(null);
      sessionStorage.removeItem(selectedGameStorageKey);
    }
  }, []);

  const selectedGame = games.find(
    (game) => game.id === selectedGameId
  );

  const selectedArtwork = selectedGame
    ? gameArtwork[selectedGame.id]
    : null;

  function handleNicknameChange(value: string) {
    const nextNickname = value.slice(0, 20);

    setNickname(nextNickname);

    if (nextNickname.trim()) {
      sessionStorage.setItem(nicknameStorageKey, nextNickname);
    } else {
      sessionStorage.removeItem(nicknameStorageKey);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedNickname = nickname.trim();

    if (!trimmedNickname || isCreating) return;

    setIsCreating(true);
    setError("");

    sessionStorage.setItem(nicknameStorageKey, trimmedNickname);

    if (selectedGameId) {
      sessionStorage.setItem(selectedGameStorageKey, selectedGameId);
    } else {
      sessionStorage.removeItem(selectedGameStorageKey);
    }

    socket.connect();

    socket.timeout(5000).emit(
      "create-room",
      {
        nickname: trimmedNickname,
        playerLimit: Number(playerLimit),
      },
      (
        timeoutError: Error | null,
        response: CreateRoomResponse
      ) => {
        setIsCreating(false);

        if (timeoutError) {
          setError(
            "Unable to reach the shenanigames server. Please try again."
          );
          return;
        }

        if (!response.success) {
          setError(response.error);
          return;
        }

        localStorage.setItem(
          "gamebase-player-id",
          response.playerId
        );

        localStorage.setItem(
          "gamebase-room-code",
          response.room.code
        );

        router.push(`/room/${response.room.code}`);
      }
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-5 py-6 text-foreground sm:px-8 sm:py-8">
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-48 top-32 h-[440px] w-[440px] rounded-full bg-accent/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-48 bottom-0 h-[440px] w-[440px] rounded-full bg-accent-secondary/[0.07] blur-[120px]"
      />

      <div className="relative mx-auto max-w-6xl">
        {/* Header */}
        <header className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="shenanigames home"
            className="text-[25px] font-black tracking-[-0.07em] sm:text-[28px]"
          >
            <span className="text-foreground">shenani</span>
            <span className="text-accent-secondary">games</span>
          </Link>

          <Link
            href="/"
            className="flex items-center gap-2 rounded-full border border-white/[0.09] bg-surface/80 px-4 py-2.5 text-xs font-semibold text-muted transition hover:border-white/20 hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            Back to home
          </Link>
        </header>

        {/* Room setup */}
        <section className="mx-auto mt-12 max-w-xl sm:mt-16">
          <div className="mb-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-accent-secondary sm:text-xs">
              Room setup
            </p>

            <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight sm:text-[40px]">
              Create a room.
            </h1>

            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Choose your room settings, then invite your friends to join.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border border-white/[0.09] bg-gradient-to-b from-[#302D34] to-[#252329] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.25)] sm:p-7"
          >
            {/* Nickname */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="nickname"
                  className="text-sm font-semibold"
                >
                  Your nickname
                </label>

                <span className="text-[11px] text-muted">
                  Up to 20 characters
                </span>
              </div>

              <input
                id="nickname"
                type="text"
                value={nickname}
                onChange={(event) =>
                  handleNicknameChange(event.target.value)
                }
                maxLength={20}
                required
                autoComplete="nickname"
                placeholder="Enter your nickname"
                className="mt-2.5 w-full rounded-2xl border border-white/[0.09] bg-[#1E1C22] px-4 py-4 text-base text-foreground outline-none transition placeholder:text-muted/45 focus:border-accent/70 focus:bg-[#211E26]"
              />
            </div>

            {/* Player limit */}
            <div className="mt-7">
              <label
                htmlFor="playerLimit"
                className="block text-sm font-semibold"
              >
                Maximum players
              </label>

              <p className="mt-1 text-xs text-muted">
                Choose how many people can join your room.
              </p>

              <div className="relative mt-3">
                <select
                  id="playerLimit"
                  value={playerLimit}
                  onChange={(event) =>
                    setPlayerLimit(event.target.value)
                  }
                  className="w-full appearance-none rounded-2xl border border-white/[0.09] bg-[#1E1C22] px-4 py-4 pr-12 text-base text-foreground outline-none transition focus:border-accent/70"
                >
                  {[3, 4, 5, 6, 7, 8].map((number) => (
                    <option key={number} value={number}>
                      {number} players
                    </option>
                  ))}
                </select>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-sm text-muted"
                >
                  ▼
                </span>
              </div>
            </div>

            {/* Selected game */}
            {selectedGame && (
              <div className="mt-7">
                <p className="mb-3 text-sm font-semibold">
                  Selected game
                </p>

                <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#211F25]">
                  <div
                    className={`relative flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br ${
                      selectedArtwork?.background ?? "from-[#393044] to-[#211e27]"
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute -right-8 -top-12 h-40 w-40 rounded-full border border-white/10"
                    />

                    <span className="relative text-6xl drop-shadow-xl">
                      {selectedArtwork?.icon ?? "🎮"}
                    </span>

                    <span
                      className="absolute bottom-4 left-4 text-[9px] font-bold tracking-[0.2em]"
                      style={{
                        color: selectedArtwork?.accent ?? "#C7A98B",
                      }}
                    >
                      {selectedArtwork?.detail ?? selectedGame.category}
                    </span>
                  </div>

                  <div className="p-4">
                    <p className="font-bold">{selectedGame.name}</p>

                    <p className="mt-1 text-xs leading-5 text-muted">
                      This game will be selected automatically when your room opens.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Private room information */}
            <div className="mt-7 flex gap-3 rounded-2xl border border-white/[0.08] bg-[#211F25] p-4">
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-accent-secondary/10 text-lg">
                <span aria-hidden="true">🔒</span>
              </div>

              <div>
                <p className="text-sm font-semibold">
                  Private room
                </p>

                <p className="mt-1 text-xs leading-5 text-muted">
                  Only people with your room code or invite link can join.
                </p>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
              >
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isCreating || !nickname.trim()}
              className="mt-7 w-full rounded-2xl bg-accent-secondary px-5 py-[17px] text-sm font-bold text-[#211D1A] shadow-[0_8px_24px_rgba(199,169,139,0.12)] transition hover:brightness-110 active:translate-y-[3px] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isCreating ? "Creating room..." : "Create room"}
            </button>

            <p className="mt-4 text-center text-[11px] leading-5 text-muted">
              Your room code will be generated after creation.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

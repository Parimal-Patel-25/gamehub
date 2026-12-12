
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "./lib/socket";
import { games } from "./lib/games";

const gameArtwork: Record<
  string,
  {
    icon: string;
    background: string;
    accent: string;
    detail: string;
    decoration: string;
  }
> = {
  impostor: {
    icon: "🕵️",
    background: "from-[#40344B] via-[#30283A] to-[#211E27]",
    accent: "#C5A9D8",
    detail: "SOCIAL DEDUCTION",
    decoration: "bg-[#B49AC8]/10",
  },
  "trivia-blitz": {
    icon: "🧠",
    background: "from-[#594630] via-[#3B3028] to-[#27211E]",
    accent: "#E4B77F",
    detail: "TRIVIA",
    decoration: "bg-[#E4B77F]/10",
  },
  "word-trap": {
    icon: "💬",
    background: "from-[#514052] via-[#382D3D] to-[#252129]",
    accent: "#D0B49A",
    detail: "WORD GAME",
    decoration: "bg-[#C7A98B]/10",
  },
  "wild-rush": {
    icon: "🃏",
    background: "from-[#3D5148] via-[#2D3B35] to-[#202725]",
    accent: "#A8C5A9",
    detail: "CARD GAME",
    decoration: "bg-[#A8C5A9]/10",
  },
  "draw-guess": {
    icon: "🎨",
    background: "from-[#514052] via-[#382D3D] to-[#252129]",
    accent: "#D0B49A",
    detail: "DRAWING GAME",
    decoration: "bg-[#C7A98B]/10",
  },
};

const nicknameStorageKey = "gamebase-session-nickname";

export default function Home() {
  const router = useRouter();

  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [selectedGame, setSelectedGame] = useState<
    (typeof games)[number] | null
  >(null);

  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState("");

  const codeInputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const savedNickname = sessionStorage.getItem(nicknameStorageKey);

    if (savedNickname) {
      setNickname(savedNickname);
    }

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    setIsConnected(socket.connected);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, []);

  function updateCode(index: number, value: string) {
    const character = value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(-1);

    const nextCode = roomCode.split("");
    nextCode[index] = character;

    const updatedCode = Array.from(
      { length: 6 },
      (_, i) => nextCode[i] || ""
    ).join("");

    setRoomCode(updatedCode);
    setJoinError("");

    if (character && index < 5) {
      codeInputs.current[index + 1]?.focus();
    }
  }

  function handleCodeKeyDown(
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (
      event.key === "Backspace" &&
      !roomCode[index] &&
      index > 0
    ) {
      codeInputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      codeInputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < 5) {
      codeInputs.current[index + 1]?.focus();
    }
  }

  function handleCodePaste(
    event: React.ClipboardEvent<HTMLInputElement>
  ) {
    event.preventDefault();

    const pastedCode = event.clipboardData
      .getData("text")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);

    if (!pastedCode) return;

    setRoomCode(pastedCode);
    setJoinError("");

    const focusIndex = Math.min(pastedCode.length, 5);
    codeInputs.current[focusIndex]?.focus();
  }

  function saveNickname() {
    const trimmedNickname = nickname.trim();

    if (trimmedNickname) {
      sessionStorage.setItem(nicknameStorageKey, trimmedNickname);
    }

    return trimmedNickname;
  }

  function handleJoinRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isJoining) return;

    const trimmedNickname = saveNickname();
    const normalizedCode = roomCode.trim().toUpperCase();

    setJoinError("");

    if (!trimmedNickname) {
      setJoinError("Please enter your nickname.");
      return;
    }

    if (trimmedNickname.length > 20) {
      setJoinError("Nicknames must be 20 characters or fewer.");
      return;
    }

    if (normalizedCode.length !== 6) {
      setJoinError("Room codes must be 6 characters long.");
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
          setJoinError(
            "Could not connect to the server. Please try again."
          );
          return;
        }

        if (
          !response.success ||
          !response.room ||
          !response.playerId
        ) {
          setJoinError(
            response.error || "Unable to join this room."
          );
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

  function handleCreateRoom(gameId?: string) {
    saveNickname();

    if (gameId) {
      sessionStorage.setItem("gamebase-selected-game", gameId);
      router.push(`/create?game=${gameId}`);
      return;
    }

    sessionStorage.removeItem("gamebase-selected-game");
    router.push("/create");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-52 top-24 h-[480px] w-[480px] rounded-full bg-accent/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-52 top-[620px] h-[500px] w-[500px] rounded-full bg-accent-secondary/[0.07] blur-[130px]"
      />

      <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-5 sm:px-8 sm:pt-7">
        {/* Header */}
        <header className="flex items-center justify-between">
          <a
            href="/"
            aria-label="shenanigames home"
            className="text-[25px] font-black tracking-[-0.07em] sm:text-[28px]"
          >
            <span className="text-foreground">shenani</span>
            <span className="text-accent-secondary">games</span>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-surface/80 px-3 py-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected === true
                    ? "bg-emerald-400"
                    : isConnected === false
                      ? "bg-red-400"
                      : "animate-pulse bg-accent-secondary"
                }`}
              />
              <span className="text-[11px] font-medium text-muted sm:text-xs">
                {isConnected === true
                  ? "Online"
                  : isConnected === false
                    ? "Offline"
                    : "Connecting"}
              </span>
            </div>

            <div className="relative">
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-surface/80 text-muted transition hover:border-white/20 hover:text-foreground active:translate-y-[2px]"
              >
                <span className="text-lg">☰</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 z-30 w-48 overflow-hidden rounded-2xl border border-white/10 bg-[#29272D] p-1.5 shadow-2xl">
                  <a
                    href="#games"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-white/5 hover:text-foreground"
                  >
                    Browse games
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      handleCreateRoom();
                    }}
                    className="block w-full rounded-xl px-4 py-3 text-left text-sm text-muted transition hover:bg-white/5 hover:text-foreground"
                  >
                    Create a room
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main room area */}
        <section className="mx-auto mt-12 max-w-xl sm:mt-16">
          <div className="mb-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-accent-secondary sm:text-xs">
              Private multiplayer
            </p>
            <h1 className="mt-3 text-[32px] font-bold leading-[1.12] tracking-tight sm:text-[40px]">
              Join or create
              <br />
              a room.
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Enter a room code to join your friends, or create a
              room and choose what to play.
            </p>
          </div>

          <div className="rounded-[28px] border border-white/[0.09] bg-gradient-to-b from-[#302D34] to-[#252329] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.25)] sm:p-7">
            <form onSubmit={handleJoinRoom}>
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
                  setNickname(event.target.value.slice(0, 20))
                }
                placeholder="Enter your nickname"
                maxLength={20}
                autoComplete="nickname"
                className="mt-2.5 w-full rounded-2xl border border-white/[0.09] bg-[#1E1C22] px-4 py-4 text-base text-foreground outline-none transition placeholder:text-muted/45 focus:border-accent/70 focus:bg-[#211E26]"
              />

              <div className="mt-7 flex items-center justify-between gap-3">
                <label className="text-sm font-semibold">
                  Room code
                </label>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  6 characters
                </span>
              </div>

              <div className="mt-3 grid grid-cols-6 gap-2 sm:gap-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      codeInputs.current[index] = element;
                    }}
                    type="text"
                    inputMode="text"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={1}
                    value={roomCode[index] || ""}
                    aria-label={`Room code character ${index + 1}`}
                    onChange={(event) =>
                      updateCode(index, event.target.value)
                    }
                    onKeyDown={(event) =>
                      handleCodeKeyDown(index, event)
                    }
                    onPaste={handleCodePaste}
                    className="h-[58px] min-w-0 rounded-2xl border border-white/[0.09] bg-[#1E1C22] text-center font-mono text-2xl font-bold uppercase text-foreground outline-none transition focus:border-accent focus:bg-accent/10 sm:h-16 sm:text-3xl"
                  />
                ))}
              </div>

              {joinError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
                >
                  {joinError}
                </p>
              )}

              <button
                type="submit"
                disabled={
                  isJoining ||
                  !nickname.trim() ||
                  roomCode.length !== 6
                }
                className="mt-6 w-full rounded-2xl bg-accent-secondary px-5 py-[17px] text-sm font-bold text-[#211D1A] shadow-[0_8px_24px_rgba(199,169,139,0.12)] transition hover:brightness-110 active:translate-y-[3px] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isJoining ? "Joining room..." : "Join room"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/[0.09]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/70">
                or
              </span>
              <div className="h-px flex-1 bg-white/[0.09]" />
            </div>

            <button
              type="button"
              onClick={() => handleCreateRoom()}
              className="w-full rounded-2xl border border-white/[0.11] bg-[#211F25] px-5 py-[17px] text-sm font-semibold text-foreground transition hover:border-accent-secondary/40 hover:bg-white/[0.04] active:translate-y-[3px]"
            >
              Create a room
            </button>
          </div>
        </section>

        {/* Game collection */}
        <section id="games" className="mt-20 sm:mt-24">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-accent-secondary sm:text-xs">
                The collection
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Browse games
              </h2>
            </div>

            <span className="pb-1 text-xs font-medium text-muted">
              {games.length} games
            </span>
          </div>

          <div className="-mx-5 overflow-x-auto px-5 pb-5 sm:-mx-8 sm:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex snap-x snap-mandatory gap-4">
              {games.map((game) => {
                const artwork = gameArtwork[game.id];

                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => setSelectedGame(game)}
                    className="group w-[80vw] max-w-[350px] flex-none snap-start overflow-hidden rounded-[26px] border border-white/[0.09] bg-[#29272D] text-left transition duration-300 hover:-translate-y-1 hover:border-white/20 active:translate-y-0"
                  >
                    <div
                      className={`relative flex h-[205px] items-center justify-center overflow-hidden bg-gradient-to-br ${artwork.background}`}
                    >
                      <div
                        aria-hidden="true"
                        className={`absolute -right-12 -top-16 h-56 w-56 rounded-full ${artwork.decoration} blur-2xl`}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -right-10 -top-10 h-52 w-52 rounded-full border border-white/[0.09]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -bottom-28 -left-16 h-64 w-64 rounded-full border border-white/[0.08]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-[0.12]"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle at 50% 50%, white 1px, transparent 1px)",
                          backgroundSize: "24px 24px",
                        }}
                      />

                      <span className="relative z-10 text-[76px] drop-shadow-2xl transition duration-300 group-hover:scale-110">
                        {artwork.icon}
                      </span>

                      <span
                        className="absolute bottom-5 left-5 text-[10px] font-bold tracking-[0.22em]"
                        style={{ color: artwork.accent }}
                      >
                        {artwork.detail}
                      </span>

                      <span className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/80 backdrop-blur-sm">
                        Available
                      </span>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-lg font-bold tracking-tight">
                          {game.name}
                        </h3>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.09] text-sm text-muted transition group-hover:border-accent-secondary/40 group-hover:text-accent-secondary">
                          →
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 min-h-10 text-[13px] leading-5 text-muted">
                        {game.description}
                      </p>

                      <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                        <span className="text-[11px] font-medium text-muted">
                          {game.minPlayers}–{game.maxPlayers} players
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-accent-secondary">
                          View game
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-1 text-center text-[11px] text-muted sm:hidden">
            Swipe to browse games
          </p>
        </section>
      </div>

      {/* Game preview */}
      {selectedGame && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
          <button
            type="button"
            aria-label="Close game preview"
            onClick={() => setSelectedGame(null)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="game-preview-title"
            className="relative w-full max-w-xl animate-[slideUp_250ms_ease-out] rounded-t-[30px] border border-white/10 bg-[#29272D] p-6 pb-8 shadow-2xl sm:rounded-[30px] sm:p-8"
          >
            <div className="mx-auto mb-6 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent-secondary">
                  {selectedGame.category}
                </p>
                <h2
                  id="game-preview-title"
                  className="mt-2 text-2xl font-bold tracking-tight"
                >
                  {selectedGame.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-muted transition hover:bg-white/10 hover:text-foreground"
              >
                ✕
              </button>
            </div>

            <p className="mt-5 text-sm leading-7 text-muted">
              {selectedGame.description}
            </p>

            <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#211F25] p-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Player range
              </p>
              <p className="mt-2 text-lg font-semibold">
                {selectedGame.minPlayers}–{selectedGame.maxPlayers} players
              </p>

              {selectedGame.modes.length > 0 && (
                <div className="mt-4 border-t border-white/[0.07] pt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                    Game modes
                  </p>
                  <p className="mt-2 text-sm text-foreground">
                    {selectedGame.modes
                      .map((mode) => mode.name)
                      .join(" · ")}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleCreateRoom(selectedGame.id)}
              className="mt-6 w-full rounded-2xl bg-accent-secondary px-5 py-[17px] text-sm font-bold text-[#211D1A] transition hover:brightness-110 active:translate-y-[3px]"
            >
              Host This Game
            </button>
          </section>
        </div>
      )}

      <style jsx global>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}

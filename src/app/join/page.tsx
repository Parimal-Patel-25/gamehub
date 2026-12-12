
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { socket } from "../lib/socket";

const nicknameStorageKey = "gamebase-session-nickname";

function JoinRoomForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    const savedNickname = sessionStorage.getItem(nicknameStorageKey);

    if (savedNickname) {
      setNickname(savedNickname);
    }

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
    setError("");

    const trimmedNickname = nickname.trim();
    const normalizedCode = roomCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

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
    sessionStorage.setItem(nicknameStorageKey, trimmedNickname);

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
          setError(
            "Could not connect to the server. Please try again."
          );
          return;
        }

        if (
          !response.success ||
          !response.room ||
          !response.playerId
        ) {
          setError(response.error || "Unable to join this room.");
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
    <main className="min-h-screen bg-[#171719] px-5 py-8 text-[#F4EFE8]">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-block text-2xl font-bold tracking-tight"
        >
          <span className="text-[#F4EFE8]">shenani</span>
          <span className="text-[#C7A98B]">games</span>
        </Link>

        <div className="mt-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C7A98B]">
            Join room
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            Enter a room
          </h1>

          <p className="mt-2 text-sm text-[#B9B2BB]">
            Enter your nickname and the six-character room code.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label
              htmlFor="nickname"
              className="mb-2 block text-sm font-medium"
            >
              Your nickname
            </label>

            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(event) =>
                handleNicknameChange(event.target.value)
              }
              maxLength={20}
              required
              placeholder="Enter your nickname"
              className="w-full rounded-xl border border-white/10 bg-[#29272D] px-4 py-4 text-base text-[#F4EFE8] outline-none transition placeholder:text-[#817B84] focus:border-[#9675A8]"
            />
          </div>

          <div>
            <label
              htmlFor="roomCode"
              className="mb-2 block text-sm font-medium"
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
              maxLength={6}
              required
              placeholder="Enter 6-character code"
              autoComplete="off"
              className="w-full rounded-xl border border-white/10 bg-[#29272D] px-4 py-4 text-center font-mono text-xl font-bold tracking-[0.3em] text-[#F4EFE8] outline-none transition placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#817B84] focus:border-[#9675A8]"
            />

            <p className="mt-2 text-xs text-[#B9B2BB]">
              Room codes are not case-sensitive.
            </p>
          </div>

          {error && (
            <p className="rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isJoining || !nickname.trim() || roomCode.length !== 6}
            className="w-full rounded-xl bg-[#9675A8] px-5 py-4 font-semibold text-white transition hover:bg-[#A587B7] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isJoining ? "Joining room..." : "Join room"}
          </button>

          <Link
            href="/"
            className="block py-2 text-center text-sm text-[#B9B2BB] transition hover:text-[#F4EFE8]"
          >
            Back to home
          </Link>
        </form>
      </div>
    </main>
  );
}

export default function JoinRoomPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#171719] px-5 py-8 text-[#F4EFE8]">
          <p className="text-sm text-[#B9B2BB]">Loading...</p>
        </main>
      }
    >
      <JoinRoomForm />
    </Suspense>
  );
}

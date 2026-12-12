
"use client";

import { useEffect, useState } from "react";

type Player = {
  id: string;
  nickname: string;
};

type Room = {
  players: Player[];
};

type WordTrapLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

type WordTrapGameUpdate =
  | {
      phase: "clue";
      clueGiverId: string;
      turnNumber: number;
      totalTurns: number;
      deadline: number;
      guessedById: null;
      scores: Record<string, number>;
    }
  | {
      phase: "turn-results";
      clueGiverId: string;
      turnNumber: number;
      totalTurns: number;
      deadline: number;
      answer: string;
      guessedById: string | null;
      scores: Record<string, number>;
    }
  | {
      phase: "leaderboard";
      leaderboard: WordTrapLeaderboardEntry[];
      scores: Record<string, number>;
    };

type WordTrapPrivateState = {
  isClueGiver: boolean;
  secretWord: string | null;
};

type WordTrapGameProps = {
  room: Room;
  playerId: string;
  wordTrapGame: WordTrapGameUpdate | null;
  privateState: WordTrapPrivateState;
  guess: string;
  setGuess: (value: string) => void;
  submittingGuess: boolean;
  guessError: string;
  hasGuessed: boolean;
  submitGuess: () => void;
  isHost: boolean;
  returningToLobby: boolean;
  returnToLobbyError: string;
  returnToLobby: () => void;
};

export default function WordTrapGame({
  room,
  playerId,
  wordTrapGame,
  privateState,
  guess,
  setGuess,
  submittingGuess,
  guessError,
  hasGuessed,
  submitGuess,
  isHost,
  returningToLobby,
  returnToLobbyError,
  returnToLobby,
}: WordTrapGameProps) {
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    if (wordTrapGame?.phase !== "clue") {
      return;
    }

    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);

    return () => window.clearInterval(interval);
  }, [
    wordTrapGame?.phase,
    wordTrapGame?.phase === "clue"
      ? wordTrapGame.turnNumber
      : undefined,
  ]);

  if (!wordTrapGame) {
    return (
      <section className="mt-12">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
            Game in progress
          </p>
          <h1 className="mt-3 text-4xl font-bold">Word Trap</h1>
        </div>

        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-10 text-center">
          <p className="text-4xl">💬</p>
          <h2 className="mt-5 text-xl font-semibold">
            Preparing your game...
          </h2>
          <p className="mt-2 text-sm text-muted">
            Your first word will appear shortly.
          </p>
        </div>
      </section>
    );
  }

  const getPlayerName = (id: string) =>
    room.players.find((player) => player.id === id)?.nickname ||
    "Player";

  const isClueGiver =
    wordTrapGame.phase === "clue" &&
    wordTrapGame.clueGiverId === playerId;

  const isTurnResults = wordTrapGame.phase === "turn-results";

  return (
    <section className="mt-12">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
          Game in progress
        </p>
        <h1 className="mt-3 text-4xl font-bold">Word Trap</h1>
        <p className="mt-3 text-muted">
          Describe the word. Guess it before anyone else.
        </p>
      </div>

      {wordTrapGame.phase === "clue" ? (
        (() => {
          const remainingMs = Math.max(
            0,
            wordTrapGame.deadline - currentTime
          );
          const remainingSeconds = Math.ceil(remainingMs / 1000);
          const progress = Math.min(
            100,
            (remainingMs / 60000) * 100
          );

          return (
            <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Turn {wordTrapGame.turnNumber} of{" "}
                    {wordTrapGame.totalTurns}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Clue giver:{" "}
                    {getPlayerName(wordTrapGame.clueGiverId)}
                  </p>
                </div>

                <div className="rounded-xl bg-background px-4 py-3 text-center">
                  <p className="text-2xl font-bold tabular-nums">
                    {remainingSeconds}s
                  </p>
                  <p className="text-xs text-muted">Remaining</p>
                </div>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full rounded-full transition-[width] duration-100 ${
                    remainingSeconds <= 10
                      ? "bg-red-400"
                      : "bg-accent"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              {isClueGiver ? (
                <div className="mt-8 rounded-2xl bg-background p-6 text-center sm:p-8">
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Your secret word
                  </p>

                  {privateState.secretWord ? (
                    <h2 className="mt-4 break-words text-4xl font-bold text-accent sm:text-5xl">
                      {privateState.secretWord}
                    </h2>
                  ) : (
                    <p className="mt-4 text-muted">
                      Loading your word...
                    </p>
                  )}

                  <div className="mt-8 border-t border-white/10 pt-6">
                    <p className="text-lg font-semibold">
                      Describe it!
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      Explain the word out loud so the other players
                      can guess it. You can use examples, phrases, and
                      any other words, but you cannot say the secret
                      word.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-8 rounded-2xl bg-background p-6 text-center sm:p-8">
                  <p className="text-4xl">👂</p>
                  <h2 className="mt-4 text-2xl font-bold">
                    Listen carefully!
                  </h2>
                  <p className="mt-3 leading-6 text-muted">
                    {getPlayerName(wordTrapGame.clueGiverId)} is
                    describing a secret word. Be the first to guess
                    it correctly!
                  </p>
                </div>
              )}

              {!isClueGiver && (
                <form
                  className="mt-6"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitGuess();
                  }}
                >
                  <label
                    htmlFor="word-trap-guess"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Your guess
                  </label>

                  <div className="flex gap-2">
                    <input
                      id="word-trap-guess"
                      type="text"
                      value={guess}
                      onChange={(event) =>
                        setGuess(event.target.value)
                      }
                      placeholder="Type your guess..."
                      autoComplete="off"
                      disabled={
                        hasGuessed ||
                        submittingGuess ||
                        remainingMs <= 0
                      }
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-background px-4 py-3 outline-none transition placeholder:text-muted/70 focus:border-accent disabled:opacity-50"
                    />

                    <button
                      type="submit"
                      disabled={
                        !guess.trim() ||
                        hasGuessed ||
                        submittingGuess ||
                        remainingMs <= 0
                      }
                      className="shrink-0 rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submittingGuess ? "..." : "Guess"}
                    </button>
                  </div>

                  {guessError && (
                    <p className="mt-3 text-sm text-red-400">
                      {guessError}
                    </p>
                  )}

                  {hasGuessed && (
                    <div className="mt-5 rounded-xl bg-background p-5 text-center">
                      <p className="text-3xl">🎯</p>
                      <h3 className="mt-3 text-lg font-semibold">
                        Correct guess!
                      </h3>
                      <p className="mt-2 text-sm text-muted">
                        You earned a point. Waiting for the next turn...
                      </p>
                    </div>
                  )}

                  {!hasGuessed && remainingMs <= 0 && (
                    <p className="mt-4 text-center text-sm text-muted">
                      Time is up. Waiting for the results...
                    </p>
                  )}
                </form>
              )}

              <div className="mt-6 border-t border-white/10 pt-5">
                <p className="text-sm font-semibold text-center text-muted">
                  Current scores
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {room.players.map((player) => (
                    <div
                      key={player.id}
                      className="rounded-xl bg-background px-3 py-3 text-center"
                    >
                      <p className="truncate text-sm font-medium">
                        {player.nickname}
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-accent">
                        {wordTrapGame.scores[player.id] ?? 0} pts
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()
      ) : isTurnResults ? (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-muted">
            Turn {wordTrapGame.turnNumber} results
          </p>

          {wordTrapGame.guessedById ? (
            <>
              <p className="mt-6 text-5xl">🎯</p>
              <h2 className="mt-5 text-3xl font-bold text-accent">
                Word guessed!
              </h2>
              <p className="mt-3 text-muted">
                {getPlayerName(wordTrapGame.guessedById)} guessed it
                first!
              </p>
            </>
          ) : (
            <>
              <p className="mt-6 text-5xl">⏱️</p>
              <h2 className="mt-5 text-2xl font-bold">
                Time is up!
              </h2>
              <p className="mt-3 text-muted">
                Nobody guessed the word this turn.
              </p>
            </>
          )}

          <div className="mt-8 rounded-2xl bg-background p-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted">
              Secret word
            </p>
            <p className="mt-3 text-3xl font-bold text-accent">
              {wordTrapGame.answer}
            </p>
          </div>

          <div className="mt-6 rounded-2xl bg-background p-5">
            <p className="text-sm text-muted">Clue giver</p>
            <p className="mt-1 font-semibold">
              {getPlayerName(wordTrapGame.clueGiverId)}
            </p>
          </div>

          <p className="mt-8 text-sm text-muted">
            Next turn starting automatically...
          </p>
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="text-center">
            <p className="text-6xl">🏆</p>
            <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted">
              Final results
            </p>
            <h2 className="mt-2 text-3xl font-bold">
              Word Trap complete!
            </h2>
            <p className="mt-3 text-muted">
              Here are the final standings.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {wordTrapGame.leaderboard.map((entry) => {
              const player = room.players.find(
                (item) => item.id === entry.playerId
              );

              return (
                <div
                  key={entry.playerId}
                  className={`flex items-center justify-between gap-4 rounded-xl px-4 py-4 ${
                    entry.placement === 1
                      ? "border border-accent/40 bg-accent/10"
                      : "bg-background"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="w-8 shrink-0 text-center text-lg font-bold text-accent">
                      #{entry.placement}
                    </span>
                    <span className="truncate font-semibold">
                      {player?.nickname || "Player"}
                    </span>
                  </div>

                  <span className="shrink-0 font-bold tabular-nums">
                    {entry.score.toLocaleString()} pts
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-8 border-t border-white/10 pt-6">
            {isHost ? (
              <>
                <h3 className="text-center text-xl font-bold">
                  What's next?
                </h3>
                <p className="mt-2 text-center text-sm text-muted">
                  Return to the lobby to choose another game.
                </p>

                <button
                  type="button"
                  onClick={returnToLobby}
                  disabled={returningToLobby}
                  className="mt-6 w-full rounded-xl border border-white/15 bg-background px-5 py-3 font-semibold transition hover:border-accent/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {returningToLobby
                    ? "Returning to lobby..."
                    : "Choose Another Game"}
                </button>

                {returnToLobbyError && (
                  <p className="mt-3 text-center text-sm text-red-400">
                    {returnToLobbyError}
                  </p>
                )}
              </>
            ) : (
              <p className="rounded-xl bg-background p-5 text-center text-sm text-muted">
                Waiting for the host to choose what happens next...
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

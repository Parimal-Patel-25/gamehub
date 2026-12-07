
"use client";

import { useEffect, useState } from "react";

type Player = {
  id: string;
  nickname: string;
};

type Room = {
  players: Player[];
};

type ImpostorPrivateInfo = {
  role: "impostor" | "player";
  secretWord: string | null;
  hint: string | null;
};

type ImpostorGameUpdate = {
  phase: "clues" | "voting" | "results";
  turnOrder?: string[];
  votesSubmitted?: number;
  voteCounts?: Record<string, number>;
  tiedPlayerIds?: string[];
  eliminatedPlayerId?: string | null;
  impostorId?: string;
  secretWord?: string;
  winner?: "players" | "impostor" | null;
};

type ImpostorGameProps = {
  room: Room;
  playerId: string;
  isHost: boolean;
  impostorInfo: ImpostorPrivateInfo | null;
  impostorGame: ImpostorGameUpdate | null;
  hasVoted: boolean;
  startingImpostorVoting: boolean;
  startVotingError: string;
  submittingVote: boolean;
  voteError: string;
  restartingGame: boolean;
  restartGameError: string;
  returningToLobby: boolean;
  returnToLobbyError: string;
  startImpostorVoting: () => void;
  submitImpostorVote: (targetPlayerId: string) => void;
  restartGame: () => void;
  returnToLobby: () => void;
};

export default function ImpostorGame({
  room,
  playerId,
  isHost,
  impostorInfo,
  impostorGame,
  hasVoted,
  startingImpostorVoting,
  startVotingError,
  submittingVote,
  voteError,
  restartingGame,
  restartGameError,
  returningToLobby,
  returnToLobbyError,
  startImpostorVoting,
  submitImpostorVote,
  restartGame,
  returnToLobby,
}: ImpostorGameProps) {
  const [selectedVote, setSelectedVote] = useState("");

  useEffect(() => {
    setSelectedVote("");
  }, [impostorGame?.phase]);

  const voteCounts = impostorGame?.voteCounts ?? {};
  const tiedPlayerIds = impostorGame?.tiedPlayerIds ?? [];

  const firstPlayerId = impostorGame?.turnOrder?.[0];

  const firstPlayer = room.players.find(
    (player) => player.id === firstPlayerId
  );

  const isFirstPlayer = firstPlayerId === playerId;

  const eliminatedPlayer = room.players.find(
    (player) => player.id === impostorGame?.eliminatedPlayerId
  );

  const actualImpostor = room.players.find(
    (player) => player.id === impostorGame?.impostorId
  );

  const totalVotes = Object.values(voteCounts).reduce(
    (total, count) => total + count,
    0
  );

  const isTie = tiedPlayerIds.length > 1;

  const didPlayerWin =
    impostorGame?.winner === "players" &&
    impostorInfo?.role === "player";

  const didImpostorWin =
    impostorGame?.winner === "impostor" &&
    impostorInfo?.role === "impostor";

  const didWin = didPlayerWin || didImpostorWin;

  const personalResultTitle = didWin ? "YOU WON!" : "YOU LOST!";

  const personalResultMessage =
    impostorInfo?.role === "impostor"
      ? didImpostorWin
        ? "The players failed to identify you. You successfully fooled everyone!"
        : "The players figured out who you were. Better luck next time!"
      : didPlayerWin
        ? "You successfully identified the Impostor. Great job!"
        : "The group failed to identify the Impostor. They fooled everyone!";

  return (
    <section className="mt-12">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
          Game in progress
        </p>
        <h1 className="mt-3 text-4xl font-bold">Impostor</h1>
        <p className="mt-3 text-muted">
          Give clues verbally, pay attention, and find the Impostor.
        </p>
      </div>

      {impostorInfo ? (
        <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-white/10 bg-surface p-8 text-center shadow-xl">
          {impostorInfo.role === "impostor" ? (
            <>
              <p className="text-6xl">🕵️</p>
              <h2 className="mt-6 text-3xl font-bold text-accent">
                You are the Impostor!
              </h2>
              <p className="mt-4 leading-7 text-muted">
                You don't know the secret word. Use your hint to figure
                out the topic while listening to everyone's clues.
              </p>

              <div className="mt-8 rounded-2xl bg-background p-6">
                <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                  Your hint
                </p>
                <p className="mt-3 text-3xl font-bold text-accent">
                  {impostorInfo.hint || "No hint available"}
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-6xl">🎭</p>
              <h2 className="mt-6 text-3xl font-bold">
                You are a Player!
              </h2>
              <p className="mt-4 leading-7 text-muted">
                You know the secret word. Give a subtle verbal clue
                without making it too obvious for the Impostor.
              </p>

              <div className="mt-8 rounded-2xl bg-background p-6">
                <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                  Your secret word
                </p>
                <p className="mt-3 text-3xl font-bold text-accent">
                  {impostorInfo.secretWord}
                </p>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-white/10 bg-surface p-10 text-center">
          <p className="text-4xl">🎲</p>
          <h2 className="mt-5 text-xl font-semibold">
            Preparing your role...
          </h2>
          <p className="mt-2 text-sm text-muted">
            Your private game information is on its way.
          </p>
        </div>
      )}

      {!impostorGame ? (
        <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-white/10 bg-surface p-8 text-center">
          <p className="text-muted">Preparing the game...</p>
        </div>
      ) : impostorGame.phase === "clues" ? (
        <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-white/10 bg-surface p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-muted">
            Phase 1
          </p>
          <h2 className="mt-2 text-2xl font-bold">
            Verbal clue round
          </h2>
          <p className="mt-4 leading-7 text-muted">
            Take turns giving one clue out loud. Discuss the clues
            together and try to figure out who doesn't know the word.
          </p>

          {firstPlayer ? (
            <div className="mt-6 rounded-2xl border border-accent/40 bg-accent/10 p-6">
              <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                First to give a clue
              </p>

              {isFirstPlayer ? (
                <>
                  <p className="mt-3 text-2xl font-bold text-accent">
                    You're going first!
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    You're the randomly selected starting player. Give
                    your clue out loud, then pass it to the next player.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-2xl font-bold text-accent">
                    {firstPlayer.nickname}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {firstPlayer.nickname} was randomly selected to
                    give the first clue.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl bg-background p-5">
              <p className="text-sm text-muted">
                Waiting for the starting player information...
              </p>
            </div>
          )}

          {isHost ? (
            <>
              <button
                type="button"
                onClick={startImpostorVoting}
                disabled={startingImpostorVoting}
                className="mt-8 w-full rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {startingImpostorVoting
                  ? "Starting voting..."
                  : "Let's Vote"}
              </button>

              {startVotingError && (
                <p className="mt-3 text-sm text-red-400">
                  {startVotingError}
                </p>
              )}
            </>
          ) : (
            <p className="mt-8 rounded-xl bg-background p-4 text-sm text-muted">
              Waiting for the host to start voting...
            </p>
          )}
        </div>
      ) : impostorGame.phase === "voting" ? (
        <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-white/10 bg-surface p-8">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted">
              Phase 2
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              Vote for the Impostor
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              Choose the player you believe is the Impostor. Your vote
              is private and won't be revealed until everyone has voted.
            </p>
          </div>

          <div className="mt-6 rounded-xl bg-background p-4 text-center">
            <p className="text-2xl font-bold">
              {impostorGame.votesSubmitted ?? 0} / {room.players.length}
            </p>
            <p className="mt-1 text-sm text-muted">
              Votes submitted
            </p>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-background">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{
                width: `${
                  ((impostorGame.votesSubmitted ?? 0) /
                    room.players.length) *
                  100
                }%`,
              }}
            />
          </div>

          {hasVoted ? (
            <div className="mt-8 rounded-xl bg-background p-6 text-center">
              <p className="text-3xl">🔒</p>
              <h3 className="mt-3 text-lg font-semibold">
                Your vote has been submitted
              </h3>
              <p className="mt-2 text-sm text-muted">
                Waiting for the other players to vote. Your selection
                is hidden from everyone else.
              </p>
            </div>
          ) : (
            <div className="mt-8">
              <h3 className="text-lg font-semibold">
                Who do you suspect?
              </h3>

              <div className="mt-4 space-y-3">
                {room.players
                  .filter((player) => player.id !== playerId)
                  .map((player) => (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => setSelectedVote(player.id)}
                      className={`w-full rounded-xl border px-4 py-4 text-left font-semibold transition ${
                        selectedVote === player.id
                          ? "border-accent bg-accent/10"
                          : "border-white/10 bg-background hover:border-accent/50"
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        {player.nickname}
                        {selectedVote === player.id && (
                          <span className="text-accent">✓</span>
                        )}
                      </span>
                    </button>
                  ))}
              </div>

              {voteError && (
                <p className="mt-4 text-sm text-red-400">
                  {voteError}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  if (selectedVote) {
                    submitImpostorVote(selectedVote);
                  }
                }}
                disabled={!selectedVote || submittingVote}
                className="mt-6 w-full rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submittingVote ? "Submitting vote..." : "Submit Vote"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-white/10 bg-surface p-8">
          {isTie ? (
            <div className="text-center">
              <p className="text-5xl">🤝</p>
              <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted">
                Final results
              </p>
              <h2 className="mt-2 text-3xl font-bold">
                It's a tie!
              </h2>
              <p className="mt-3 text-muted">
                Nobody has won yet. The tied players are{" "}
                {tiedPlayerIds
                  .map(
                    (id) =>
                      room.players.find((player) => player.id === id)
                        ?.nickname || "Unknown"
                  )
                  .join(", ")}
                .
              </p>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-6xl">{didWin ? "🏆" : "💔"}</p>
              <p
                className={`mt-5 text-4xl font-extrabold ${
                  didWin ? "text-accent" : "text-red-400"
                }`}
              >
                {impostorInfo ? personalResultTitle : "Game Over"}
              </p>
              <p className="mt-4 leading-7 text-muted">
                {impostorInfo
                  ? personalResultMessage
                  : impostorGame.winner === "players"
                    ? "The players identified the Impostor!"
                    : "The Impostor fooled the players!"}
              </p>
            </div>
          )}

          <div className="mt-8 rounded-2xl bg-background p-6 text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted">
              The Impostor was
            </p>
            <p className="mt-3 text-2xl font-bold text-accent">
              {actualImpostor?.nickname || "Unknown player"}
            </p>
            <p className="mt-2 text-sm text-muted">
              Secret word: {impostorGame.secretWord}
            </p>
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold">Vote totals</h3>
            <div className="mt-4 space-y-3">
              {room.players.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between gap-4 rounded-xl bg-background px-4 py-3"
                >
                  <span className="font-medium">
                    {player.nickname}
                  </span>
                  <span className="font-semibold">
                    {voteCounts[player.id] ?? 0}{" "}
                    {(voteCounts[player.id] ?? 0) === 1
                      ? "vote"
                      : "votes"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-background p-5 text-center">
            {isTie ? (
              <p className="text-sm text-muted">
                A revote among the tied players will be needed.
              </p>
            ) : (
              <>
                <h3 className="text-lg font-semibold">Most votes</h3>
                <p className="mt-2 text-xl font-bold">
                  {eliminatedPlayer?.nickname || "No result"}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {totalVotes} votes cast
                </p>
              </>
            )}
          </div>

          <div className="mt-8 border-t border-white/10 pt-6">
            {isHost ? (
              <>
                <h3 className="text-center text-xl font-bold">
                  What's next?
                </h3>
                <p className="mt-2 text-center text-sm text-muted">
                  Start another round or return to the lobby to choose a different game.
                </p>

                <button
                  type="button"
                  onClick={restartGame}
                  disabled={restartingGame || returningToLobby}
                  className="mt-6 w-full rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {restartingGame ? "Starting new round..." : "Play Again"}
                </button>

                {restartGameError && (
                  <p className="mt-3 text-center text-sm text-red-400">
                    {restartGameError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={returnToLobby}
                  disabled={restartingGame || returningToLobby}
                  className="mt-3 w-full rounded-xl border border-white/15 bg-background px-5 py-3 font-semibold transition hover:border-accent/50 disabled:cursor-not-allowed disabled:opacity-50"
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

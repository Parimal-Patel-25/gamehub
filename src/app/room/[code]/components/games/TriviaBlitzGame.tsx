
"use client";

import { useEffect, useState } from "react";

type Player = {
  id: string;
  nickname: string;
};

type Room = {
  players: Player[];
};

type TriviaQuestion = {
  category: string;
  difficulty: string;
  type: "multiple" | "boolean";
  question: string;
  options: string[];
  questionNumber: number;
  totalQuestions: number;
  deadline: number;
};

type TriviaLeaderboardEntry = {
  playerId: string;
  score: number;
  placement: number;
};

type TriviaGameUpdate =
  | {
      phase: "question";
      question: TriviaQuestion;
      answersSubmitted: number;
      totalPlayers: number;
    }
  | {
      phase: "results";
      questionNumber: number;
      totalQuestions: number;
      correctAnswer: string;
    }
  | {
      phase: "leaderboard";
      leaderboard: TriviaLeaderboardEntry[];
    };

type TriviaPlayerState = {
  hasAnswered: boolean;
  result: {
    correctAnswer: string;
    pointsEarned: number;
    wasCorrect: boolean;
  } | null;
};

type TriviaBlitzGameProps = {
  room: Room;
  isHost: boolean;
  triviaGame: TriviaGameUpdate | null;
  triviaPlayerState: TriviaPlayerState;
  submittingAnswer: boolean;
  answerError: string;
  restartingGame: boolean;
  restartGameError: string;
  returningToLobby: boolean;
  returnToLobbyError: string;
  submitTriviaAnswer: (answer: string) => void;
  restartGame: () => void;
  returnToLobby: () => void;
};

export default function TriviaBlitzGame({
  room,
  isHost,
  triviaGame,
  triviaPlayerState,
  submittingAnswer,
  answerError,
  returningToLobby,
  returnToLobbyError,
  submitTriviaAnswer,
  returnToLobby,
}: TriviaBlitzGameProps) {
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    if (triviaGame?.phase !== "question") {
      return;
    }

    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);

    return () => window.clearInterval(interval);
  }, [triviaGame?.phase]);

  if (!triviaGame) {
    return (
      <section className="mt-12">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
            Game in progress
          </p>
          <h1 className="mt-3 text-4xl font-bold">Trivia Blitz</h1>
        </div>

        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-10 text-center">
          <p className="text-4xl">🧠</p>
          <h2 className="mt-5 text-xl font-semibold">
            Preparing your questions...
          </h2>
          <p className="mt-2 text-sm text-muted">
            Your first question will appear shortly.
          </p>
        </div>
      </section>
    );
  }

  const renderAttribution = () => (
    <p className="mt-8 text-center text-xs text-muted">
      Trivia questions provided by{" "}
      <a
        href="https://opentdb.com/"
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        Open Trivia Database
      </a>
      {" "}· CC BY-SA 4.0
    </p>
  );

  return (
    <section className="mt-12">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
          Game in progress
        </p>
        <h1 className="mt-3 text-4xl font-bold">Trivia Blitz</h1>
        <p className="mt-3 text-muted">
          Ten questions. Twenty seconds each. Earn points for speed and accuracy.
        </p>
      </div>

      {triviaGame.phase === "question" ? (
        (() => {
          const question = triviaGame.question;
          const remainingMs = Math.max(0, question.deadline - currentTime);
          const remainingSeconds = Math.ceil(remainingMs / 1000);
          const progress = Math.min(100, (remainingMs / 20000) * 100);

          return (
            <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Question {question.questionNumber} of {question.totalQuestions}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {question.category} · {question.difficulty}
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
                    remainingSeconds <= 5 ? "bg-red-400" : "bg-accent"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-8 rounded-2xl bg-background p-6 sm:p-8">
                <h2 className="text-center text-xl font-bold leading-8 sm:text-2xl">
                  {question.question}
                </h2>
              </div>

              <div className="mt-6 space-y-3">
                {question.options.map((option, index) => (
                  <button
                    key={`${option}-${index}`}
                    type="button"
                    onClick={() => submitTriviaAnswer(option)}
                    disabled={
                      triviaPlayerState.hasAnswered ||
                      submittingAnswer ||
                      remainingMs <= 0
                    }
                    className="w-full rounded-xl border border-white/10 bg-background px-5 py-4 text-left font-semibold transition hover:border-accent/60 hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-sm text-muted">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span>{option}</span>
                    </span>
                  </button>
                ))}
              </div>

              {submittingAnswer && (
                <p className="mt-5 text-center text-sm text-muted">
                  Submitting your answer...
                </p>
              )}

              {triviaPlayerState.hasAnswered && (
                <div className="mt-6 rounded-xl bg-background p-5 text-center">
                  <p className="text-3xl">🔒</p>
                  <h3 className="mt-3 text-lg font-semibold">
                    Answer submitted!
                  </h3>
                  <p className="mt-2 text-sm text-muted">
                    Your answer is locked. You can wait while the other players finish.
                  </p>
                </div>
              )}

              {!triviaPlayerState.hasAnswered &&
                remainingMs <= 0 && (
                  <div className="mt-6 rounded-xl bg-background p-5 text-center">
                    <p className="text-sm text-muted">
                      Time is up. Waiting for the question results...
                    </p>
                  </div>
                )}

              {answerError && (
                <p className="mt-4 text-center text-sm text-red-400">
                  {answerError}
                </p>
              )}

              <div className="mt-6 border-t border-white/10 pt-5 text-center">
                <p className="text-sm text-muted">
                  {triviaGame.answersSubmitted} / {triviaGame.totalPlayers} players answered
                </p>
              </div>
            </div>
          );
        })()
      ) : triviaGame.phase === "results" ? (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-muted">
            Question {triviaGame.questionNumber} results
          </p>

          {triviaPlayerState.result ? (
            <>
              <p className="mt-6 text-5xl">
                {triviaPlayerState.result.wasCorrect ? "🎯" : "❌"}
              </p>

              <h2
                className={`mt-5 text-3xl font-bold ${
                  triviaPlayerState.result.wasCorrect
                    ? "text-accent"
                    : "text-red-400"
                }`}
              >
                {triviaPlayerState.result.wasCorrect
                  ? "Correct!"
                  : "Not quite!"}
              </h2>

              <p className="mt-3 text-muted">
                {triviaPlayerState.result.wasCorrect
                  ? `You earned ${triviaPlayerState.result.pointsEarned} points.`
                  : "You didn't earn points for this question."}
              </p>
            </>
          ) : (
            <>
              <p className="mt-6 text-5xl">⏱️</p>
              <h2 className="mt-5 text-2xl font-bold">
                Question complete
              </h2>
              <p className="mt-3 text-muted">
                You did not submit an answer in time.
              </p>
            </>
          )}

          <div className="mt-8 rounded-2xl bg-background p-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted">
              Correct answer
            </p>
            <p className="mt-3 text-2xl font-bold text-accent">
              {triviaGame.correctAnswer}
            </p>
          </div>

          <p className="mt-8 text-sm text-muted">
            Next question starting automatically...
          </p>
          <div className="mx-auto mt-4 h-1.5 max-w-xs overflow-hidden rounded-full bg-background">
            <div className="h-full w-full origin-left animate-[shrink_5s_linear_forwards] rounded-full bg-accent" />
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="text-center">
            <p className="text-6xl">🏆</p>
            <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted">
              Final results
            </p>
            <h2 className="mt-2 text-3xl font-bold">
              Trivia Blitz complete!
            </h2>
            <p className="mt-3 text-muted">
              Here are the final standings.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {triviaGame.leaderboard.map((entry) => {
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

      {renderAttribution()}
    </section>
  );
}

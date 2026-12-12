
"use client";

import { useEffect, useRef, useState } from "react";
import type {
  DrawGuessChainEntry,
  DrawGuessGameUpdate,
  DrawGuessPrivateState,
  DrawGuessStroke,
} from "../../hooks/useDrawGuessGame";

type Player = {
  id: string;
  nickname: string;
};

type Room = {
  players: Player[];
};

type BestArtistResult = {
  playerId: string;
  votes: number;
};

type DrawGuessGameProps = {
  room: Room;
  playerId: string;
  game: DrawGuessGameUpdate | null;
  privateState: DrawGuessPrivateState | null;
  guess: string;
  setGuess: (value: string) => void;
  submitting: boolean;
  error: string;
  hasSubmitted: boolean;
  updateDrawing: (drawing: DrawGuessStroke[]) => void;
  submitDrawing: (drawing: DrawGuessStroke[]) => void;
  submitGuess: () => void;
  submitClassicGuess: () => void;
  voteForArtist: (artistId: string) => void;
  isHost: boolean;
  restartingGame: boolean;
  restartGameError: string;
  returningToLobby: boolean;
  returnToLobbyError: string;
  restartGame: () => void;
  returnToLobby: () => void;
};

const COLORS = [
  "#F4EFE8",
  "#222024",
  "#E76F51",
  "#E9C46A",
  "#8AB17D",
  "#6C9BCF",
  "#B18ACB",
  "#E58AB1",
];

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 560;

export default function DrawGuessGame({
  room,
  playerId,
  game,
  privateState,
  guess,
  setGuess,
  submitting,
  error,
  hasSubmitted,
  updateDrawing,
  submitDrawing,
  submitGuess,
  submitClassicGuess,
  voteForArtist,
  isHost,
  restartingGame,
  restartGameError,
  returningToLobby,
  returnToLobbyError,
  restartGame,
  returnToLobby,
}: DrawGuessGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef<DrawGuessStroke[]>([]);
  const activeStrokeRef = useRef<DrawGuessStroke | null>(null);

  const [drawing, setDrawing] = useState<DrawGuessStroke[]>([]);
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [eraser, setEraser] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [revealIndex, setRevealIndex] = useState(0);

  const getPlayerName = (id: string) =>
    room.players.find((player) => player.id === id)?.nickname ||
    "Player";

  const isDrawPass = game?.mode === "draw-pass";

  const isMyTurn =
    Boolean(game?.currentPlayerId) &&
    game?.currentPlayerId === playerId;

  const isDrawingTurn =
    Boolean(
      game &&
      privateState?.isCurrentPlayer &&
      privateState.action === "draw" &&
      (game.phase === "drawing" || game.phase === "guessing")
    );

  const isGuessingTurn =
    Boolean(
      game &&
      privateState?.isCurrentPlayer &&
      privateState.action === "guess" &&
      game.phase === "guessing"
    );

  const isClassicArtist =
    Boolean(
      game &&
      !isDrawPass &&
      game.phase === "drawing" &&
      isMyTurn
    );

  const isClassicGuesser =
    Boolean(
      game &&
      !isDrawPass &&
      game.phase === "drawing" &&
      !isMyTurn
    );

  const canDraw =
    Boolean(isClassicArtist || isDrawingTurn) &&
    !hasSubmitted;

  const visibleDrawing =
    isDrawPass
      ? privateState?.drawing ?? drawing
      : game?.drawing ?? drawing;

  useEffect(() => {
    if (
      game?.phase !== "drawing" &&
      game?.phase !== "guessing"
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);

    return () => window.clearInterval(interval);
  }, [game?.phase, game?.roundNumber, game?.actionNumber]);

  useEffect(() => {
    const incomingDrawing =
      privateState?.isCurrentPlayer && privateState.drawing
        ? privateState.drawing
        : game?.drawing ?? [];

    if (!isDrawingTurn && !isClassicArtist) {
      drawingRef.current = incomingDrawing;
      setDrawing(incomingDrawing);
    }
  }, [
    privateState,
    game?.drawing,
    isDrawingTurn,
    isClassicArtist,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    context.clearRect(
      0,
      0,
      CANVAS_WIDTH,
      CANVAS_HEIGHT
    );

    context.fillStyle = "#171719";
    context.fillRect(
      0,
      0,
      CANVAS_WIDTH,
      CANVAS_HEIGHT
    );

    const strokes = drawing;

    for (const stroke of strokes) {
      if (stroke.points.length === 0) {
        continue;
      }

      context.beginPath();
      context.strokeStyle = stroke.color;
      context.lineWidth = stroke.width;
      context.lineCap = "round";
      context.lineJoin = "round";

      context.moveTo(
        stroke.points[0].x * CANVAS_WIDTH,
        stroke.points[0].y * CANVAS_HEIGHT
      );

      for (let i = 1; i < stroke.points.length; i++) {
        context.lineTo(
          stroke.points[i].x * CANVAS_WIDTH,
          stroke.points[i].y * CANVAS_HEIGHT
        );
      }

      if (stroke.points.length === 1) {
        context.lineTo(
          stroke.points[0].x * CANVAS_WIDTH + 0.1,
          stroke.points[0].y * CANVAS_HEIGHT + 0.1
        );
      }

      context.stroke();
    }
  }, [drawing]);

  useEffect(() => {
    if (game?.phase === "reveal") {
      setRevealIndex(0);
    }
  }, [game?.phase, game?.roundNumber]);

  function getRemainingTime() {
    if (!game?.deadline) {
      return 0;
    }

    return Math.max(
      0,
      Math.ceil((game.deadline - currentTime) / 1000)
    );
  }

  function getPoint(
    event: React.PointerEvent<HTMLCanvasElement>
  ) {
    const canvas = canvasRef.current;

    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();

    return {
      x: Math.max(
        0,
        Math.min(1, (event.clientX - rect.left) / rect.width)
      ),
      y: Math.max(
        0,
        Math.min(1, (event.clientY - rect.top) / rect.height)
      ),
    };
  }

  function handlePointerDown(
    event: React.PointerEvent<HTMLCanvasElement>
  ) {
    if (!canDraw) {
      return;
    }

    const point = getPoint(event);

    if (!point) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);

    const stroke: DrawGuessStroke = {
      color: eraser ? "#171719" : selectedColor,
      width: eraser ? 32 : 6,
      points: [point],
    };

    activeStrokeRef.current = stroke;

    const nextDrawing = [
      ...drawingRef.current,
      stroke,
    ];

    drawingRef.current = nextDrawing;
    setDrawing(nextDrawing);

    if (!isDrawPass) {
      updateDrawing(nextDrawing);
    }
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLCanvasElement>
  ) {
    if (!canDraw || !activeStrokeRef.current) {
      return;
    }

    const point = getPoint(event);

    if (!point) {
      return;
    }

    const updatedStroke = {
      ...activeStrokeRef.current,
      points: [
        ...activeStrokeRef.current.points,
        point,
      ],
    };

    activeStrokeRef.current = updatedStroke;

    const nextDrawing = [
      ...drawingRef.current.slice(0, -1),
      updatedStroke,
    ];

    drawingRef.current = nextDrawing;
    setDrawing(nextDrawing);

    if (!isDrawPass) {
      updateDrawing(nextDrawing);
    }
  }

  function handlePointerUp() {
    activeStrokeRef.current = null;
  }

  function clearCanvas() {
    if (!canDraw) {
      return;
    }

    drawingRef.current = [];
    setDrawing([]);

    if (!isDrawPass) {
      updateDrawing([]);
    }
  }

  function handleSubmitDrawing() {
    if (!canDraw || !isDrawPass) {
      return;
    }

    submitDrawing(drawingRef.current);
  }

  function handleGuessSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (isClassicGuesser) {
      submitClassicGuess();
    } else if (isGuessingTurn) {
      submitGuess();
    }
  }

  function renderDrawingCanvas() {
    return (
      <div className="mt-6">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-background">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block aspect-[900/560] w-full touch-none ${
              canDraw ? "cursor-crosshair" : "cursor-default"
            }`}
          />
        </div>

        {canDraw && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    setSelectedColor(color);
                    setEraser(false);
                  }}
                  aria-label={`Select ${color}`}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    selectedColor === color && !eraser
                      ? "scale-110 border-accent"
                      : "border-white/20"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEraser((value) => !value)}
                className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                  eraser
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-white/10 bg-background"
                }`}
              >
                Eraser
              </button>

              <button
                type="button"
                onClick={clearCanvas}
                className="rounded-lg border border-white/10 bg-background px-3 py-2 text-sm font-semibold transition hover:border-accent/50"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {isDrawPass && canDraw && (
          <button
            type="button"
            onClick={handleSubmitDrawing}
            disabled={submitting || hasSubmitted}
            className="mt-5 w-full rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Pass Drawing"}
          </button>
        )}
      </div>
    );
  }

  if (!game) {
    return (
      <section className="mt-12">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
            Game in progress
          </p>
          <h1 className="mt-3 text-4xl font-bold">
            Draw & Guess
          </h1>
        </div>

        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-10 text-center">
          <p className="text-4xl">🎨</p>
          <h2 className="mt-5 text-xl font-semibold">
            Preparing your game...
          </h2>
          <p className="mt-2 text-sm text-muted">
            Your first turn will appear shortly.
          </p>
        </div>
      </section>
    );
  }

  const remainingSeconds = getRemainingTime();
  const progress = Math.min(
    100,
    (remainingSeconds / (game.phase === "guessing" ? 20 : 60)) * 100
  );

  const chain: DrawGuessChainEntry[] = game.chain ?? [];
  const revealEntry = chain[revealIndex];

  return (
    <section className="mt-12">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">
          Game in progress
        </p>
        <h1 className="mt-3 text-4xl font-bold">
          Draw & Guess
        </h1>
        <p className="mt-3 text-muted">
          {isDrawPass
            ? "Follow the drawing chain and see where it leads."
            : "Draw the word. Guess before time runs out."}
        </p>
      </div>

      {(game.phase === "drawing" ||
        game.phase === "guessing") && (
        <div className="mx-auto mt-10 max-w-3xl rounded-3xl border border-white/10 bg-surface p-5 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              {isDrawPass ? (
                <>
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Round {game.roundNumber} of {game.totalRounds}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Action {game.actionNumber} of {game.totalActions}
                  </p>
                </>
              ) : (
                <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                  Classic Draw & Guess
                </p>
              )}

              <p className="mt-1 text-sm text-muted">
                {game.currentPlayerId
                  ? `${getPlayerName(game.currentPlayerId)}'s turn`
                  : "Current turn"}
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

          {isClassicArtist || isDrawingTurn ? (
            <>
              <div className="mt-6 rounded-2xl bg-background p-5 text-center">
                <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                  {isDrawPass ? "Your drawing prompt" : "Your secret word"}
                </p>

                <h2 className="mt-3 break-words text-3xl font-bold text-accent sm:text-4xl">
                  {privateState?.secretWord ??
                    privateState?.prompt ??
                    "Loading your prompt..."}
                </h2>

                <p className="mt-3 text-sm text-muted">
                  {privateState?.prompt
                    ? "Draw what the previous player guessed."
                    : "Draw this without showing the word to anyone."}
                </p>
              </div>

              {renderDrawingCanvas()}
            </>
          ) : isClassicGuesser || isGuessingTurn ? (
            <>
              <div className="mt-6 rounded-2xl bg-background p-5 text-center">
                <p className="text-3xl">👀</p>
                <h2 className="mt-3 text-xl font-bold">
                  {isDrawPass ? "What is this drawing?" : "Guess the word!"}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {isDrawPass
                    ? "Study the drawing and enter your interpretation."
                    : `${getPlayerName(game.currentPlayerId ?? "")} is drawing. Be the first to guess correctly!`}
                </p>
              </div>

              {isDrawPass && (
                <div className="mt-6">
                  {renderDrawingCanvas()}
                </div>
              )}

              {isClassicGuesser && (
                <div className="mt-6">
                  {renderDrawingCanvas()}
                </div>
              )}

              <form className="mt-6" onSubmit={handleGuessSubmit}>
                <label
                  htmlFor="draw-guess-input"
                  className="mb-2 block text-sm font-semibold"
                >
                  Your guess
                </label>

                <div className="flex gap-2">
                  <input
                    id="draw-guess-input"
                    type="text"
                    value={guess}
                    onChange={(event) => setGuess(event.target.value)}
                    placeholder="Type your guess..."
                    autoComplete="off"
                    disabled={
                      submitting ||
                      hasSubmitted ||
                      remainingSeconds <= 0
                    }
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-background px-4 py-3 outline-none transition placeholder:text-muted/70 focus:border-accent disabled:opacity-50"
                  />

                  <button
                    type="submit"
                    disabled={
                      !guess.trim() ||
                      submitting ||
                      hasSubmitted ||
                      remainingSeconds <= 0
                    }
                    className="shrink-0 rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? "..." : "Guess"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="mt-8 rounded-2xl bg-background p-8 text-center">
              <p className="text-4xl">⏳</p>
              <h2 className="mt-4 text-xl font-semibold">
                Waiting for the next turn
              </h2>
              <p className="mt-2 text-sm text-muted">
                Your private turn will appear when it is your turn.
              </p>
            </div>
          )}

          {error && (
            <p className="mt-4 text-center text-sm text-red-400">
              {error}
            </p>
          )}

          {hasSubmitted && (
            <p className="mt-4 text-center text-sm text-muted">
              Submitted. Waiting for the next turn...
            </p>
          )}
        </div>
      )}

      {game.phase === "turn-results" && (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-8 text-center">
          <p className="text-5xl">
            {game.guessedById ? "🎯" : "⏱️"}
          </p>

          <h2 className="mt-5 text-2xl font-bold">
            {game.guessedById
              ? `${getPlayerName(game.guessedById)} guessed it!`
              : "Time is up!"}
          </h2>

          <p className="mt-3 text-muted">
            {game.guessedById
              ? "The correct answer was guessed."
              : "Nobody guessed the word this turn."}
          </p>

          {game.answer && (
            <div className="mt-7 rounded-2xl bg-background p-6">
              <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                The word was
              </p>
              <p className="mt-3 text-3xl font-bold text-accent">
                {game.answer}
              </p>
            </div>
          )}

          {!isDrawPass && game.scores && (
            <div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {room.players.map((player) => (
                <div
                  key={player.id}
                  className="rounded-xl bg-background px-3 py-3 text-center"
                >
                  <p className="truncate text-sm font-medium">
                    {player.nickname}
                  </p>
                  <p className="mt-1 text-lg font-bold text-accent">
                    {game.scores?.[player.id] ?? 0} pts
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="mt-8 text-sm text-muted">
            Next turn starting automatically...
          </p>
        </div>
      )}

      {game.phase === "reveal" && (
        <div className="mx-auto mt-10 max-w-3xl rounded-3xl border border-white/10 bg-surface p-5 sm:p-8">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted">
              Round {game.roundNumber} complete
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              The drawing chain
            </h2>
            <p className="mt-2 text-sm text-muted">
              See how the original word changed along the way.
            </p>
          </div>

          <div className="mt-6 rounded-2xl bg-background p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Original word
            </p>
            <p className="mt-2 text-2xl font-bold text-accent">
              {game.originalWord ?? "—"}
            </p>
          </div>

          {revealEntry ? (
            <div className="mt-5 rounded-2xl border border-white/10 bg-background p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-muted">
                  Step {revealIndex + 1} of {chain.length}
                </p>
                <p className="text-sm text-muted">
                  {getPlayerName(revealEntry.playerId)}
                </p>
              </div>

              {revealEntry.type === "guess" ? (
                <div className="mt-6 py-10 text-center">
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Guess
                  </p>
                  <p className="mt-3 break-words text-3xl font-bold text-accent">
                    {revealEntry.guess || "No guess"}
                  </p>
                </div>
              ) : (
                <div className="mt-5">
                  <div className="overflow-hidden rounded-xl border border-white/10">
                    <canvas
                      width={CANVAS_WIDTH}
                      height={CANVAS_HEIGHT}
                      ref={(canvas) => {
                        if (!canvas) return;

                        const context = canvas.getContext("2d");
                        if (!context) return;

                        context.fillStyle = "#171719";
                        context.fillRect(
                          0,
                          0,
                          CANVAS_WIDTH,
                          CANVAS_HEIGHT
                        );

                        for (const stroke of revealEntry.drawing ?? []) {
                          if (!stroke.points.length) continue;

                          context.beginPath();
                          context.strokeStyle = stroke.color;
                          context.lineWidth = stroke.width;
                          context.lineCap = "round";
                          context.lineJoin = "round";

                          context.moveTo(
                            stroke.points[0].x * CANVAS_WIDTH,
                            stroke.points[0].y * CANVAS_HEIGHT
                          );

                          for (
                            let i = 1;
                            i < stroke.points.length;
                            i++
                          ) {
                            context.lineTo(
                              stroke.points[i].x * CANVAS_WIDTH,
                              stroke.points[i].y * CANVAS_HEIGHT
                            );
                          }

                          context.stroke();
                        }
                      }}
                      className="block aspect-[900/560] w-full"
                    />
                  </div>
                  <p className="mt-3 text-center text-sm text-muted">
                    Drawing by {getPlayerName(revealEntry.playerId)}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-6 text-center text-muted">
              No chain entries to display.
            </p>
          )}

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                setRevealIndex((index) => Math.max(0, index - 1))
              }
              disabled={revealIndex === 0}
              className="rounded-xl border border-white/10 bg-background px-4 py-3 text-sm font-semibold disabled:opacity-40"
            >
              Previous
            </button>

            <p className="text-sm tabular-nums text-muted">
              {chain.length ? revealIndex + 1 : 0} / {chain.length}
            </p>

            <button
              type="button"
              onClick={() =>
                setRevealIndex((index) =>
                  Math.min(chain.length - 1, index + 1)
                )
              }
              disabled={revealIndex >= chain.length - 1}
              className="rounded-xl border border-white/10 bg-background px-4 py-3 text-sm font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-muted">
            Next round starting automatically...
          </p>
        </div>
      )}

      {game.phase === "voting" && (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="text-center">
            <p className="text-5xl">🎨</p>
            <h2 className="mt-4 text-2xl font-bold">
              Best Artist
            </h2>
            <p className="mt-2 text-muted">
              Vote for the player whose drawings impressed you most.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {room.players
              .filter((player) => player.id !== playerId)
              .map((player) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => voteForArtist(player.id)}
                  disabled={submitting || hasSubmitted}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-background px-5 py-4 text-left font-semibold transition hover:border-accent/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>{player.nickname}</span>
                  <span className="text-sm text-accent">
                    Vote
                  </span>
                </button>
              ))}
          </div>

          {hasSubmitted && (
            <p className="mt-6 text-center text-sm text-muted">
              Your vote is in. Waiting for everyone else...
            </p>
          )}

          {error && (
            <p className="mt-4 text-center text-sm text-red-400">
              {error}
            </p>
          )}
        </div>
      )}

      {game.phase === "leaderboard" && (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="text-center">
            <p className="text-6xl">🏆</p>
            <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted">
              Final results
            </p>
            <h2 className="mt-2 text-3xl font-bold">
              Draw & Guess complete!
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {(game.leaderboard ?? []).map((entry) => (
              <div
                key={entry.playerId}
                className={`flex items-center justify-between gap-4 rounded-xl px-4 py-4 ${
                  entry.placement === 1
                    ? "border border-accent/40 bg-accent/10"
                    : "bg-background"
                }`}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="w-8 shrink-0 text-center font-bold text-accent">
                    #{entry.placement}
                  </span>
                  <span className="truncate font-semibold">
                    {getPlayerName(entry.playerId)}
                  </span>
                </div>
                <span className="shrink-0 font-bold tabular-nums">
                  {entry.score} pts
                </span>
              </div>
            ))}
          </div>

          {renderEndGameActions()}
        </div>
      )}

      {game.phase === "game-over" && (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <div className="text-center">
            <p className="text-6xl">🏆</p>
            <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted">
              Draw & Pass complete
            </p>
            <h2 className="mt-2 text-3xl font-bold">
              Game Over
            </h2>
          </div>

          {game.votingEnabled && (
            <div className="mt-8">
              <h3 className="text-center text-xl font-bold">
                Best Artist
              </h3>

              <div className="mt-5 space-y-3">
                {(
                  game.bestArtistResults as
                    | BestArtistResult[]
                    | undefined
                )?.map((result) => (
                  <div
                    key={result.playerId}
                    className="flex items-center justify-between rounded-xl bg-background px-4 py-4"
                  >
                    <span className="font-semibold">
                      {getPlayerName(result.playerId)}
                    </span>
                    <span className="font-bold text-accent">
                      {result.votes} {result.votes === 1 ? "vote" : "votes"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {renderEndGameActions()}
        </div>
      )}
    </section>
  );

  function renderEndGameActions() {
    return (
      <div className="mt-8 border-t border-white/10 pt-6">
        {isHost ? (
          <>
            <h3 className="text-center text-xl font-bold">
              What's next?
            </h3>
            <p className="mt-2 text-center text-sm text-muted">
              Return to the lobby to choose another game, or play again.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={restartGame}
                disabled={restartingGame}
                className="rounded-xl bg-accent px-5 py-3 font-semibold text-background transition hover:brightness-110 disabled:opacity-50"
              >
                {restartingGame ? "Starting..." : "Play Again"}
              </button>

              <button
                type="button"
                onClick={returnToLobby}
                disabled={returningToLobby}
                className="rounded-xl border border-white/15 bg-background px-5 py-3 font-semibold transition hover:border-accent/50 disabled:opacity-50"
              >
                {returningToLobby
                  ? "Returning..."
                  : "Choose Another Game"}
              </button>
            </div>

            {(restartGameError || returnToLobbyError) && (
              <p className="mt-4 text-center text-sm text-red-400">
                {restartGameError || returnToLobbyError}
              </p>
            )}
          </>
        ) : (
          <p className="rounded-xl bg-background p-5 text-center text-sm text-muted">
            Waiting for the host to choose what happens next...
          </p>
        )}
      </div>
    );
  }
}

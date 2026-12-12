
"use client";

import { useEffect, useState } from "react";
import type {
  DrawGuessMode,
  DrawGuessSettings as DrawGuessSettingsType,
} from "../../hooks/useDrawGuessSettings";

type DrawGuessSettingsProps = {
  settings: DrawGuessSettingsType;
  isHost: boolean;
  hasStarted: boolean;
  playerCount: number;
  updating: boolean;
  error: string;
  onSave: (settings: DrawGuessSettingsType) => void;
};

const DrawGuessSettings = ({
  settings,
  isHost,
  hasStarted,
  playerCount,
  updating,
  error,
  onSave,
}: DrawGuessSettingsProps) => {
  const [mode, setMode] = useState<DrawGuessMode>(settings.mode);
  const [votingEnabled, setVotingEnabled] = useState(
    settings.votingEnabled
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setMode(settings.mode);
    setVotingEnabled(settings.votingEnabled);
  }, [settings]);

  const supportsDrawPass = [4, 6, 8].includes(playerCount);
  const drawPassInvalid = mode === "draw-pass" && !supportsDrawPass;

  const canSave =
    isHost &&
    !hasStarted &&
    !updating &&
    !drawPassInvalid;

  function handleSave() {
    if (!canSave) return;

    onSave({
      mode,
      votingEnabled,
    });
  }

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#302B34] to-surface shadow-lg shadow-black/10">
      <button
        type="button"
        onClick={() => setExpanded((current: boolean) => !current)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-white/[0.03] sm:p-5"
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-secondary">
            Draw & Guess
          </p>

          <h3 className="mt-1 font-semibold text-foreground">
            Game Settings
          </h3>

          <p className="mt-1 text-xs text-muted">
            {settings.mode === "classic"
              ? "Classic Draw & Guess"
              : "Draw & Pass"}
            {" · "}
            {settings.votingEnabled
              ? "Best Artist voting enabled"
              : "Best Artist voting disabled"}
          </p>
        </div>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/15 text-muted">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      {expanded && (
        <div className="border-t border-white/10 p-4 sm:p-5">
          {!isHost && (
            <p className="mb-4 text-sm text-muted">
              Only the host can change Draw & Guess settings.
            </p>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="draw-guess-mode"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Game Mode
              </label>

              <select
                id="draw-guess-mode"
                value={mode}
                onChange={(event) =>
                  setMode(event.target.value as DrawGuessMode)
                }
                disabled={!isHost || hasStarted || updating}
                className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent-secondary/60 focus:ring-2 focus:ring-accent-secondary/15 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="classic">
                  Classic Draw & Guess
                </option>
                <option value="draw-pass">
                  Draw & Pass
                </option>
              </select>

              <p className="mt-2 text-xs text-muted">
                {mode === "classic"
                  ? "One player draws while everyone else guesses. Correct guesses and artists earn points."
                  : "Players alternate drawing and guessing, passing the chain around the group."}
              </p>
            </div>

            {mode === "draw-pass" && (
              <div
                className={`rounded-xl border p-3 ${
                  drawPassInvalid
                    ? "border-amber-400/30 bg-amber-400/10"
                    : "border-white/10 bg-black/10"
                }`}
              >
                <p
                  className={`text-sm font-semibold ${
                    drawPassInvalid
                      ? "text-amber-300"
                      : "text-foreground"
                  }`}
                >
                  {drawPassInvalid
                    ? "Unsupported player count"
                    : "Draw & Pass player requirement"}
                </p>

                <p className="mt-1 text-xs text-muted">
                  Draw & Pass requires exactly 4, 6, or 8 players.
                  There are currently {playerCount} players in this room.
                </p>
              </div>
            )}

            <div className="rounded-xl border border-white/10 bg-black/10 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    Best Artist Voting
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Players vote for their favorite artist after all rounds.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={votingEnabled}
                  aria-label="Enable Best Artist voting"
                  onClick={() =>
                    setVotingEnabled((current: boolean) => !current)
                  }
                  disabled={!isHost || hasStarted || updating}
                  className={`relative flex h-7 w-12 shrink-0 self-end rounded-full transition sm:self-auto disabled:cursor-not-allowed disabled:opacity-60 ${
                    votingEnabled ? "bg-accent" : "bg-white/20"
                  }`}
                >
                  <span
                    className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      votingEnabled
                        ? "translate-x-5"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            {isHost && !hasStarted && (
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updating ? "Saving settings..." : "Save Settings"}
              </button>
            )}

            {hasStarted && (
              <p className="text-xs text-muted">
                Draw & Guess settings are locked once the game starts.
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300"
              >
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default DrawGuessSettings;

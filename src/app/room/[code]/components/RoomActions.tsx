
import type { Game } from "../../../lib/games";

type RoomActionsProps = {
  isHost: boolean;
  hasStarted: boolean;
  selectedGame: Game | undefined;
  enoughPlayers: boolean;
  everyoneReady: boolean;
  isConnected: boolean;
  starting: boolean;
  startError: string;
  onStartGame: () => void;
};

export default function RoomActions({
  isHost,
  hasStarted,
  selectedGame,
  enoughPlayers,
  everyoneReady,
  isConnected,
  starting,
  startError,
  onStartGame,
}: RoomActionsProps) {
  if (hasStarted) {
    return (
      <div className="mt-6 rounded-3xl border border-accent-secondary/30 bg-gradient-to-br from-accent-secondary/10 to-surface p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-secondary/15 text-2xl">
          🎮
        </div>
        <p className="mt-4 text-lg font-semibold text-foreground">
          {selectedGame?.name || "Game"} starting...
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
          Everyone is ready. Your game will begin here once its gameplay is implemented.
        </p>
      </div>
    );
  }

  const canStart =
    Boolean(selectedGame) &&
    enoughPlayers &&
    everyoneReady &&
    isConnected &&
    !starting;

  const statusMessage = !selectedGame
    ? "Select a game before starting."
    : !enoughPlayers
      ? `${selectedGame.name} needs at least ${selectedGame.minPlayers} players.`
      : !everyoneReady
        ? "Waiting for everyone to be connected and ready."
        : !isConnected
          ? "Reconnecting to the room..."
          : "Everyone is ready. You can start the game.";

  return (
    <section className="mt-6">
      {isHost ? (
        <div className="overflow-hidden rounded-3xl border border-accent-secondary/25 bg-gradient-to-br from-[#332D32] to-surface shadow-xl shadow-black/10">
          <div className="p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-secondary/15 text-xl">
                👑
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  Host controls
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Start the game when the room is ready.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartGame}
              disabled={!canStart}
              className="mt-6 w-full rounded-2xl bg-accent-secondary px-6 py-4 text-base font-bold text-background shadow-lg shadow-black/10 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              {starting ? "Starting..." : "Start Game"}
            </button>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-black/15 p-3">
              <span
                className={`mt-0.5 text-sm ${
                  canStart ? "text-green-400" : "text-accent-secondary"
                }`}
              >
                {canStart ? "✓" : "•"}
              </span>
              <p className="text-sm leading-5 text-muted">
                {statusMessage}
              </p>
            </div>

            {startError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300"
              >
                {startError}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-white/10 bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-xl">
              ⏳
            </div>
            <div>
              <p className="font-semibold text-foreground">
                Waiting for the host
              </p>
              <p className="mt-1 text-sm text-muted">
                The host will start the game once everyone is ready.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}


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
      <div className="mt-6 rounded-2xl border border-green-500/30 bg-green-500/10 p-5 text-center">
        <p className="text-lg font-semibold text-green-400">
          {selectedGame?.name || "Game"} starting...
        </p>
        <p className="mt-2 text-sm text-muted">
          Everyone is ready. Your game will begin here once its gameplay is implemented.
        </p>
      </div>
    );
  }

  return (
    <>
      {isHost && (
        <div className="mt-4 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
          <button
            type="button"
            onClick={onStartGame}
            disabled={
              !selectedGame ||
              !enoughPlayers ||
              !everyoneReady ||
              !isConnected ||
              starting
            }
            className="w-full rounded-xl bg-accent-secondary px-6 py-4 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {starting ? "Starting..." : "Start Game"}
          </button>

          <p className="mt-3 text-center text-sm text-muted">
            {!selectedGame
              ? "Select a game before starting."
              : !enoughPlayers
                ? `${selectedGame.name} needs at least ${selectedGame.minPlayers} players.`
                : !everyoneReady
                  ? "Waiting for everyone to be connected and ready."
                  : "Everyone is ready. Start the game when you're ready!"}
          </p>

          {startError && (
            <p className="mt-3 text-center text-sm text-red-400">
              {startError}
            </p>
          )}
        </div>
      )}

      {!isHost && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-surface-secondary p-5">
          <p className="font-medium">Waiting for the host</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            The host will choose a game and start it when everyone is ready.
          </p>
        </div>
      )}

      {isHost && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-surface-secondary p-5">
          <p className="font-medium">You're the host</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Choose a game above, then start it once everyone is ready.
          </p>
        </div>
      )}
    </>
  );
}

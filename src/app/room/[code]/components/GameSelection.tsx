
import { games } from "../../../lib/games";

type GameSelectionProps = {
  selectedGameId: string | null;
  playerLimit: number;
  playerCount: number;
  isHost: boolean;
  hasStarted: boolean;
  selectingGame: boolean;
  selectGameError: string;
  isConnected: boolean;
  onSelectGame: (gameId: string) => void;
};

const gameIcons: Record<string, string> = {
  impostor: "🕵️",
  "trivia-blitz": "🧠",
  "word-trap": "🗣️",
};

export default function GameSelection({
  selectedGameId,
  playerLimit,
  playerCount,
  isHost,
  hasStarted,
  selectingGame,
  selectGameError,
  isConnected,
  onSelectGame,
}: GameSelectionProps) {
  const selectedGame = games.find((game) => game.id === selectedGameId);

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
      <div>
        <h2 className="text-xl font-semibold">Choose a game</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {isHost
            ? "Choose what everyone will play. You can change your selection until the game starts."
            : "The host will choose which game everyone will play."}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => {
          const isSelected = selectedGameId === game.id;
          const canFitRoom =
            playerLimit >= game.minPlayers &&
            playerLimit <= game.maxPlayers;

          return (
            <button
              key={game.id}
              type="button"
              onClick={() => onSelectGame(game.id)}
              disabled={
                !isHost ||
                hasStarted ||
                selectingGame ||
                !isConnected ||
                !canFitRoom
              }
              className={`rounded-2xl border p-5 text-left transition ${
                isSelected
                  ? "border-accent-secondary bg-accent-secondary/10"
                  : "border-white/10 bg-surface-secondary hover:border-white/30"
              } disabled:cursor-not-allowed disabled:opacity-70`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-3xl">
                  {gameIcons[game.id] || "🎮"}
                </span>

                {isSelected && (
                  <span className="rounded-full bg-accent-secondary/20 px-3 py-1 text-xs font-semibold text-accent-secondary">
                    Selected
                  </span>
                )}
              </div>

              <h3 className="mt-4 font-semibold">{game.name}</h3>

              <p className="mt-2 text-sm leading-6 text-muted">
                {game.description}
              </p>

              <p className="mt-4 text-xs font-medium text-accent-secondary">
                {game.minPlayers}–{game.maxPlayers} players
              </p>

              {game.modes.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  {game.modes.map((mode) => mode.name).join(" · ")}
                </p>
              )}

              {!canFitRoom && (
                <p className="mt-2 text-xs text-red-400">
                  Not compatible with this room's player limit.
                </p>
              )}
            </button>
          );
        })}
      </div>

      {selectingGame && (
        <p className="mt-4 text-center text-sm text-muted">
          Updating game selection...
        </p>
      )}

      {selectGameError && (
        <p className="mt-4 text-center text-sm text-red-400">
          {selectGameError}
        </p>
      )}

      {!selectedGame && (
        <p className="mt-5 rounded-xl bg-surface-secondary p-4 text-center text-sm text-muted">
          {isHost
            ? "Select a game above to continue."
            : "Waiting for the host to select a game."}
        </p>
      )}

      {selectedGame && (
        <div className="mt-5 rounded-xl bg-surface-secondary p-4">
          <p className="text-sm font-medium">
            Selected game:{" "}
            <span className="text-accent-secondary">
              {selectedGame.name}
            </span>
          </p>
          <p className="mt-1 text-sm text-muted">
            Requires {selectedGame.minPlayers}–{selectedGame.maxPlayers} players.
            Currently in room: {playerCount}.
          </p>
        </div>
      )}
    </section>
  );
}

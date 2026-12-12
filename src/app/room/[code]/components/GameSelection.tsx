
import Image from "next/image";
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
  const selectedGame = games.find(
    (game) => game.id === selectedGameId
  );

  const canChangeGame =
    isHost && !hasStarted && !selectingGame && isConnected;

  const canFitSelectedGame = selectedGame
    ? playerLimit >= selectedGame.minPlayers &&
      playerLimit <= selectedGame.maxPlayers
    : false;

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#302B34] to-surface shadow-xl shadow-black/10">
      <div className="p-5 sm:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-secondary">
              Game selection
            </p>
            <h2 className="mt-2 text-xl font-semibold text-foreground">
              {selectedGame ? selectedGame.name : "Choose a game"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {isHost
                ? "Choose what everyone will play."
                : "The host chooses the game for the room."}
            </p>
          </div>

          <span className="w-fit rounded-full border border-white/10 bg-black/15 px-3 py-1.5 text-xs text-muted">
            {games.length} games available
          </span>
        </div>

        {selectedGame ? (
          <>
            <div className="relative mt-6 aspect-[16/8] w-full overflow-hidden rounded-2xl border border-white/10 bg-surface-secondary sm:aspect-[16/7]">
              <Image
                src={selectedGame.image}
                alt={`${selectedGame.name} game artwork`}
                fill
                priority
                sizes="(max-width: 640px) 100vw, 900px"
                className="object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-secondary">
                  {selectedGame.category}
                </p>
                <h3 className="mt-1 text-xl font-bold text-white sm:text-3xl">
                  {selectedGame.name}
                </h3>
                <p className="mt-2 hidden max-w-xl text-sm leading-5 text-white/80 sm:block">
                  {selectedGame.description}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-black/15 p-3">
                <p className="text-xs text-muted">Players required</p>
                <p className="mt-1 font-semibold text-foreground">
                  {selectedGame.minPlayers}–{selectedGame.maxPlayers}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/15 p-3">
                <p className="text-xs text-muted">Players in room</p>
                <p className="mt-1 font-semibold text-foreground">
                  {playerCount} / {playerLimit}
                </p>
              </div>
            </div>

            {selectedGame.modes.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Available modes
                </p>

                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedGame.modes.map((mode) => (
                    <span
                      key={mode.id}
                      title={mode.description}
                      className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent-secondary"
                    >
                      {mode.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!canFitSelectedGame && (
              <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                This game is incompatible with the current room player limit.
              </p>
            )}
          </>
        ) : (
          <div className="mt-6 flex aspect-[16/8] items-center justify-center rounded-2xl border border-dashed border-white/15 bg-black/10 p-6 text-center sm:aspect-[16/7]">
            <div>
              <p className="text-3xl">🎮</p>
              <p className="mt-3 font-medium text-foreground">
                No game selected
              </p>
              <p className="mt-1 text-sm text-muted">
                {isHost
                  ? "Choose a game below to see its artwork and details."
                  : "Waiting for the host to choose a game."}
              </p>
            </div>
          </div>
        )}

        <div className="mt-6">
          <label
            htmlFor="room-game-select"
            className="mb-2 block text-sm font-semibold text-foreground"
          >
            {isHost ? "Change game" : "Selected game"}
          </label>

          <div className="relative">
            <select
              id="room-game-select"
              value={selectedGameId || ""}
              onChange={(event) => onSelectGame(event.target.value)}
              disabled={!canChangeGame}
              className="w-full appearance-none rounded-xl border border-white/10 bg-surface-secondary px-4 py-3.5 pr-11 text-sm font-medium text-foreground outline-none transition focus:border-accent-secondary/60 focus:ring-2 focus:ring-accent-secondary/15 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <option value="" disabled>
                Select a game
              </option>

              {games.map((game) => {
                const canFitRoom =
                  playerLimit >= game.minPlayers &&
                  playerLimit <= game.maxPlayers;

                const unavailable =
                  game.status !== "available" || !canFitRoom;

                return (
                  <option
                    key={game.id}
                    value={game.id}
                    disabled={unavailable}
                  >
                    {game.name}
                    {!canFitRoom ? " — Incompatible room size" : ""}
                    {game.status !== "available" ? " — Coming soon" : ""}
                  </option>
                );
              })}
            </select>

            <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>

          {!isHost && (
            <p className="mt-2 text-xs text-muted">
              Only the host can change the selected game.
            </p>
          )}

          {isHost && !isConnected && (
            <p className="mt-2 text-xs text-red-300">
              Reconnecting to the room. Game selection is temporarily unavailable.
            </p>
          )}

          {selectingGame && (
            <p className="mt-3 text-sm text-accent-secondary">
              Updating game selection...
            </p>
          )}

          {selectGameError && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300"
            >
              {selectGameError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

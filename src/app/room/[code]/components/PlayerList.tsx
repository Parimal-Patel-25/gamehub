
type Player = {
  id: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
};

type PlayerListProps = {
  players: Player[];
  playerLimit: number;
  playerId: string;
  hasStarted: boolean;
  isConnected: boolean;
  onToggleReady: () => void;
};

export default function PlayerList({
  players,
  playerLimit,
  playerId,
  hasStarted,
  isConnected,
  onToggleReady,
}: PlayerListProps) {
  const currentPlayer = players.find(
    (player) => player.id === playerId
  );

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Players</h2>
          <p className="mt-1 text-sm text-muted">
            {players.length} of {playerLimit} players
          </p>
        </div>

        <span className="w-fit rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent-secondary">
          Private room
        </span>
      </div>

      <div className="mt-6 space-y-3">
        {players.map((player) => (
          <div
            key={player.id}
            className="flex items-center justify-between rounded-2xl bg-surface-secondary p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/20 text-lg">
                {player.nickname.charAt(0).toUpperCase()}
              </div>

              <div>
                <p className="font-medium">
                  {player.nickname}
                  {player.id === playerId ? " (You)" : ""}
                </p>

                {player.isHost && (
                  <p className="mt-1 text-xs text-accent-secondary">
                    Host
                  </p>
                )}
              </div>
            </div>

            <div className="text-right">
              <p
                className={`text-sm font-semibold ${
                  player.isReady ? "text-green-400" : "text-red-400"
                }`}
              >
                {player.isReady ? "Ready" : "Unready"}
              </p>

              <p
                className={`mt-1 text-xs ${
                  player.isConnected ? "text-muted" : "text-red-400"
                }`}
              >
                {player.isConnected ? "Connected" : "Disconnected"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {currentPlayer && (
        <div className="mt-6">
          <button
            type="button"
            onClick={onToggleReady}
            disabled={
              !currentPlayer.isConnected ||
              !isConnected ||
              hasStarted
            }
            className={`w-full rounded-xl px-6 py-4 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${
              currentPlayer.isReady ? "bg-red-600" : "bg-green-600"
            }`}
          >
            {currentPlayer.isReady ? "Unready" : "Ready"}
          </button>
        </div>
      )}
    </section>
  );
}

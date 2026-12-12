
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

  const availableSlots = Math.max(0, playerLimit - players.length);

  return (
    <section className="mt-6 rounded-[28px] border border-white/[0.09] bg-gradient-to-b from-[#302D34] to-[#252329] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.14)] sm:p-7">
      {/* Section heading */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Players
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Everyone in the room.
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#211F25] px-4 py-2.5 text-right">
          <p className="font-mono text-xl font-bold tabular-nums text-foreground">
            {players.length}
            <span className="text-muted">/{playerLimit}</span>
          </p>
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
            Players
          </p>
        </div>
      </div>

      {/* Player list */}
      <div className="mt-6 space-y-2.5">
        {players.map((player) => {
          const isCurrentPlayer = player.id === playerId;

          return (
            <div
              key={player.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition sm:p-4 ${
                isCurrentPlayer
                  ? "border-accent/30 bg-accent/[0.09]"
                  : "border-white/[0.06] bg-[#211F25]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* Initial */}
                <div
                  className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl text-base font-bold ${
                    isCurrentPlayer
                      ? "bg-accent/20 text-accent-secondary"
                      : "bg-white/[0.06] text-foreground"
                  }`}
                >
                  {player.nickname.charAt(0).toUpperCase()}
                </div>

                {/* Name and role */}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                      {player.nickname}
                    </p>

                    {isCurrentPlayer && (
                      <span className="text-[10px] font-medium text-accent-secondary">
                        YOU
                      </span>
                    )}
                  </div>

                  {player.isHost && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-secondary">
                      <span aria-hidden="true">♛</span>
                      Host
                    </p>
                  )}
                </div>
              </div>

              {/* Player status */}
              <div className="flex flex-none flex-col items-end gap-1.5">
                <span
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    !player.isConnected
                      ? "text-red-400"
                      : player.isReady
                        ? "text-emerald-400"
                        : "text-[#D5B77D]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      !player.isConnected
                        ? "bg-red-400"
                        : player.isReady
                          ? "bg-emerald-400"
                          : "bg-[#D5B77D]"
                    }`}
                  />
                  {!player.isConnected
                    ? "Disconnected"
                    : player.isReady
                      ? "Ready"
                      : "Not ready"}
                </span>

                {player.isConnected && (
                  <span className="text-[10px] text-muted">
                    Connected
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Available slots */}
      {availableSlots > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-white/[0.11] px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] text-muted">
            <span aria-hidden="true">+</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted">
              Waiting for players
            </p>
            <p className="mt-0.5 text-[11px] text-muted/70">
              {availableSlots} {availableSlots === 1 ? "spot" : "spots"} available
            </p>
          </div>
        </div>
      )}

      {/* Ready action */}
      {currentPlayer && (
        <div className="mt-6 border-t border-white/[0.08] pt-5">
          <div className="mb-3">
            <p className="text-sm font-semibold">
              Your readiness
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              {currentPlayer.isReady
                ? "You're ready. You can change your status anytime before the game starts."
                : "Let everyone know when you're ready to play."}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleReady}
            disabled={
              !currentPlayer.isConnected ||
              !isConnected ||
              hasStarted
            }
            className={`w-full rounded-2xl px-5 py-[16px] text-sm font-bold transition active:translate-y-[3px] disabled:cursor-not-allowed disabled:opacity-40 ${
              currentPlayer.isReady
                ? "border border-white/[0.11] bg-[#211F25] text-foreground hover:border-accent-secondary/40"
                : "bg-accent-secondary text-[#211D1A] shadow-[0_8px_24px_rgba(199,169,139,0.10)] hover:brightness-110"
            }`}
          >
            {currentPlayer.isReady ? "I'm not ready" : "I'm ready"}
          </button>
        </div>
      )}
    </section>
  );
}

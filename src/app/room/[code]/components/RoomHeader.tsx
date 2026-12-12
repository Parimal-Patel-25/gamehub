
type RoomHeaderProps = {
  roomCode: string;
  hasStarted: boolean;
  leaving: boolean;
  leaveError: string;
  copied: boolean;
  onLeaveRoom: () => void;
  onCopyInviteLink: () => void;
};

export default function RoomHeader({
  roomCode,
  hasStarted,
  leaving,
  leaveError,
  copied,
  onLeaveRoom,
  onCopyInviteLink,
}: RoomHeaderProps) {
  if (hasStarted) {
    return (
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 rounded-2xl border border-white/[0.09] bg-surface px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
            Room
          </span>
          <span className="font-mono text-sm font-bold tracking-[0.2em] text-accent-secondary">
            {roomCode}
          </span>
        </div>

        <button
          type="button"
          onClick={onLeaveRoom}
          disabled={leaving}
          className="rounded-xl border border-white/[0.09] bg-surface px-4 py-3 text-xs font-semibold text-muted transition hover:border-white/20 hover:text-foreground active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {leaving ? "Leaving..." : "Leave room"}
        </button>

        {leaveError && (
          <p className="sr-only" role="alert">
            {leaveError}
          </p>
        )}
      </header>
    );
  }

  return (
    <header>
      {/* Header actions */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-[21px] font-black tracking-[-0.07em]">
          <span className="text-foreground">shenani</span>
          <span className="text-accent-secondary">games</span>
        </div>

        <button
          type="button"
          onClick={onLeaveRoom}
          disabled={leaving}
          className="flex items-center gap-2 rounded-full border border-white/[0.09] bg-surface/80 px-4 py-2.5 text-xs font-semibold text-muted transition hover:border-white/20 hover:text-foreground active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">←</span>
          {leaving ? "Leaving..." : "Leave room"}
        </button>
      </div>

      {leaveError && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
        >
          {leaveError}
        </p>
      )}

      {/* Room heading */}
      <div className="mt-10 sm:mt-12">
        <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-accent-secondary sm:text-xs">
          Multiplayer
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Room lobby
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted">
          Choose a game and get everyone ready.
        </p>
      </div>

      {/* Room code and invite */}
      <section className="mt-7 rounded-[24px] border border-white/[0.09] bg-gradient-to-br from-[#302D34] to-[#252329] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.16)] sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              Your room code
            </p>

            <p className="mt-2 font-mono text-3xl font-bold tracking-[0.2em] text-accent-secondary sm:text-4xl">
              {roomCode}
            </p>

            <p className="mt-2 text-xs text-muted">
              Share this code or send an invite link.
            </p>
          </div>

          <button
            type="button"
            onClick={onCopyInviteLink}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent-secondary px-5 py-4 text-sm font-bold text-[#211D1A] transition hover:brightness-110 active:translate-y-[3px] sm:w-auto sm:min-w-[175px]"
          >
            <span aria-hidden="true">↗</span>
            {copied ? "Link copied!" : "Copy invite link"}
          </button>
        </div>
      </section>
    </header>
  );
}

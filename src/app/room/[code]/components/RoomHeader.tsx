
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
  return (
    <>
      <button
        type="button"
        onClick={onLeaveRoom}
        disabled={leaving}
        className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span aria-hidden="true">←</span>
        {leaving ? "Leaving room..." : "Leave room"}
      </button>

      {leaveError && (
        <p className="mt-3 text-sm text-red-400">{leaveError}</p>
      )}

      <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-secondary">
            Gamebase lobby
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            {hasStarted ? "Game starting..." : "Your room is ready."}
          </h1>
          <p className="mt-3 text-muted">
            {hasStarted
              ? "Everyone is ready. Get ready to play!"
              : "Invite your friends and get the game night started."}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-surface px-6 py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Room code
          </p>
          <p className="mt-1 text-3xl font-bold tracking-[0.2em] text-accent-secondary">
            {roomCode}
          </p>
        </div>
      </div>

      <section className="mt-10 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Invite your friends</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Share this link with anyone you'd like to invite.
            </p>
          </div>

          <button
            type="button"
            onClick={onCopyInviteLink}
            className="rounded-xl bg-accent-secondary px-5 py-3 font-semibold text-background transition hover:brightness-110"
          >
            {copied ? "Link copied!" : "Copy invite link"}
          </button>
        </div>
      </section>
    </>
  );
}

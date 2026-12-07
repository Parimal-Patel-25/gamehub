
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
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-surface px-3 py-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Room
          </span>
          <span className="font-bold tracking-widest text-accent-secondary">
            {roomCode}
          </span>
        </div>

        <button
          type="button"
          onClick={onLeaveRoom}
          disabled={leaving}
          className="rounded-xl border border-white/10 bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {leaving ? "Leaving..." : "Leave"}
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

      <div className="mt-6 flex flex-col gap-4 sm:mt-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-secondary">
            GameHub lobby
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:mt-3 sm:text-5xl">
            Your room is ready.
          </h1>
          <p className="mt-2 text-sm text-muted sm:mt-3 sm:text-base">
            Invite your friends and get the game night started.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-surface px-5 py-3 sm:px-6 sm:py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Room code
          </p>
          <p className="mt-1 text-2xl font-bold tracking-[0.2em] text-accent-secondary sm:text-3xl">
            {roomCode}
          </p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-white/10 bg-surface p-4 sm:mt-10 sm:rounded-3xl sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold sm:text-xl">
              Invite your friends
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted sm:mt-2">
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

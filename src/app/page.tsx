
const games = [
  {
    name: "Impostor",
    description: "Find the player who doesn't know the secret word.",
    players: "3–8 players",
    icon: "🕵️",
    category: "SOCIAL DEDUCTION",
  },
  {
    name: "Draw & Pass",
    description: "Draw, guess, and watch the chaos unfold.",
    players: "3–8 players",
    icon: "🎨",
    category: "CREATIVE",
  },
  {
    name: "Majority Rules",
    description: "Guess what everyone else is thinking.",
    players: "3–8 players",
    icon: "🗳️",
    category: "PARTY",
  },
  {
    name: "Trivia Blitz",
    description: "Put your knowledge to the test.",
    players: "3–8 players",
    icon: "🧠",
    category: "TRIVIA",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#171719] text-[#F4EFE8]">
      {/* Navigation */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9675A8] text-xl text-[#171719]">
              🎮
            </div>
            <span className="text-xl font-bold tracking-tight">
              game<span className="text-[#C7A98B]">base</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-[#B9B2BB] sm:flex">
            <a href="#games" className="transition hover:text-[#F4EFE8]">
              Games
            </a>
            <a href="#how-it-works" className="transition hover:text-[#F4EFE8]">
              How it works
            </a>
          </nav>

          <a
            href="#play"
            className="rounded-lg border border-[#9675A8]/60 px-4 py-2 text-sm font-medium text-[#D8C4E3] transition hover:bg-[#9675A8]/15"
          >
            Play with friends
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-[#9675A8]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-[#C7A98B]/5 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 md:grid-cols-2 md:py-32">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#9675A8]/30 bg-[#9675A8]/10 px-4 py-2 text-xs font-medium tracking-wide text-[#D8C4E3]">
              <span className="h-2 w-2 rounded-full bg-[#C7A98B]" />
              YOUR NEXT GAME NIGHT STARTS HERE
            </div>

            <h1 className="max-w-xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
              Good games.
              <br />
              Great friends.
              <br />
              <span className="text-[#B99ACB]">One place.</span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-[#B9B2BB]">
              Bring your friends together for quick games, friendly competition,
              and plenty of laughs. No accounts. No hassle. Just play.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#play"
                className="rounded-xl bg-[#9675A8] px-7 py-4 font-semibold text-[#171719] shadow-lg shadow-[#9675A8]/10 transition hover:bg-[#AA8CBA]"
              >
                Get started
                <span className="ml-2">→</span>
              </a>

              <a
                href="#games"
                className="rounded-xl border border-white/15 px-7 py-4 font-semibold text-[#F4EFE8] transition hover:border-[#C7A98B]/60 hover:bg-white/5"
              >
                Explore games
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm text-[#9D969F]">
              <span>✦ No account required</span>
              <span>✦ Play in your browser</span>
            </div>
          </div>

          {/* Decorative game preview */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-0 rotate-6 rounded-3xl bg-[#9675A8]/10" />

            <div className="relative rounded-3xl border border-white/10 bg-[#222024] p-6 shadow-2xl shadow-black/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium tracking-widest text-[#C7A98B]">
                    GAME NIGHT
                  </p>
                  <h2 className="mt-1 text-xl font-bold">The Lobby</h2>
                </div>
                <span className="rounded-full bg-[#9675A8]/15 px-3 py-1 text-xs text-[#D8C4E3]">
                  4 players
                </span>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3">
                {[
                  { name: "Alex", emoji: "🧑🏻", color: "#9675A8" },
                  { name: "Jamie", emoji: "👩🏽", color: "#C7A98B" },
                  { name: "Taylor", emoji: "🧑🏾", color: "#82718F" },
                  { name: "You", emoji: "😎", color: "#A88D76" },
                ].map((player) => (
                  <div
                    key={player.name}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-[#2D2930] p-3"
                  >
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full text-xl"
                      style={{ backgroundColor: `${player.color}30` }}
                    >
                      {player.emoji}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{player.name}</p>
                      <p className="text-xs text-[#A99EAA]">Ready to play</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl border border-[#9675A8]/20 bg-[#9675A8]/10 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Waiting for host</span>
                  <span className="text-xs text-[#C7A98B]">● Connected</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#171719]">
                  <div className="h-full w-3/4 rounded-full bg-[#9675A8]" />
                </div>
                <p className="mt-2 text-xs text-[#B9B2BB]">
                  Your friends are ready. Are you?
                </p>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 rounded-xl border border-white/10 bg-[#29272D] px-4 py-3 shadow-xl">
              <span className="text-sm">🎲</span>
              <span className="ml-2 text-sm font-medium">
                Let the fun begin
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Create / Join */}
      <section id="play" className="border-y border-white/10 bg-[#1D1B1F]">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-10 text-center">
            <p className="text-sm font-semibold tracking-widest text-[#C7A98B]">
              JUMP RIGHT IN
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              How do you want to play?
            </h2>
            <p className="mt-3 text-[#B9B2BB]">
              Start a room or join one your friends have already created.
            </p>
          </div>

          <div className="mx-auto grid max-w-3xl gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-[#9675A8]/30 bg-[#29242D] p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#9675A8]/20 text-2xl">
                ✨
              </div>
              <h3 className="mt-5 text-xl font-bold">Create a room</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-[#B9B2BB]">
                Host your own game night. Invite friends with a simple link or
                room code.
              </p>
              <button
                disabled
                className="mt-6 w-full cursor-not-allowed rounded-xl bg-[#9675A8] px-5 py-3 font-semibold text-[#171719] opacity-60"
              >
                Create room — coming soon
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#252328] p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C7A98B]/15 text-2xl">
                🚪
              </div>
              <h3 className="mt-5 text-xl font-bold">Join a room</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-[#B9B2BB]">
                Have an invite code? Enter it here and jump into the game.
              </p>
              <input
                type="text"
                disabled
                placeholder="Enter room code"
                className="mt-6 w-full rounded-xl border border-white/10 bg-[#171719] px-4 py-3 text-center tracking-widest text-[#F4EFE8] outline-none placeholder:tracking-normal placeholder:text-[#77717B]"
              />
              <button
                disabled
                className="mt-3 w-full cursor-not-allowed rounded-xl border border-[#C7A98B]/40 px-5 py-3 font-semibold text-[#C7A98B] opacity-60"
              >
                Join room — coming soon
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Games */}
      <section id="games" className="mx-auto max-w-7xl px-6 py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold tracking-widest text-[#C7A98B]">
              THE GAME COLLECTION
            </p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              Something for everyone.
            </h2>
            <p className="mt-3 max-w-xl text-[#B9B2BB]">
              From clever guessing games to friendly competition, find your
              group's next favorite.
            </p>
          </div>
          <span className="text-sm text-[#A99EAA]">
            8 games planned for launch
          </span>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((game) => (
            <article
              key={game.name}
              className="group rounded-2xl border border-white/10 bg-[#222024] p-5 transition hover:-translate-y-1 hover:border-[#9675A8]/50 hover:bg-[#29252D]"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#9675A8]/15 text-3xl transition group-hover:bg-[#9675A8]/25">
                {game.icon}
              </div>

              <p className="mt-6 text-[10px] font-bold tracking-widest text-[#C7A98B]">
                {game.category}
              </p>
              <h3 className="mt-2 text-lg font-bold">{game.name}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-[#B9B2BB]">
                {game.description}
              </p>

              <div className="mt-5 border-t border-white/10 pt-4 text-xs text-[#A99EAA]">
                👥 {game.players}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="border-t border-white/10 bg-[#1D1B1F]"
      >
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="text-center">
            <p className="text-sm font-semibold tracking-widest text-[#C7A98B]">
              SIMPLE BY DESIGN
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              Three steps. That's it.
            </h2>
          </div>

          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Create or join",
                description:
                  "Start a private room or enter a friend's invite code.",
                icon: "🏠",
              },
              {
                number: "02",
                title: "Bring your friends",
                description:
                  "Share your room link and wait for everyone to arrive.",
                icon: "👥",
              },
              {
                number: "03",
                title: "Pick a game & play",
                description:
                  "Choose a game, get everyone ready, and have fun.",
                icon: "🎉",
              },
            ].map((step) => (
              <div key={step.number} className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#9675A8]/30 bg-[#9675A8]/10 text-3xl">
                  {step.icon}
                </div>
                <p className="mt-5 text-xs font-bold tracking-widest text-[#C7A98B]">
                  STEP {step.number}
                </p>
                <h3 className="mt-2 text-xl font-bold">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-[#B9B2BB]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-[#A99EAA] sm:flex-row">
          <p>
            © {new Date().getFullYear()} gamebase. Made for game nights.
          </p>
          <p className="text-[#C7A98B]">
            Your games. Your people. One place.
          </p>
        </div>
      </footer>
    </main>
  );
}

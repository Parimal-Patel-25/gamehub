
"use client";

import { useEffect, useState } from "react";

type TriviaBlitzSettings = {
  categoryMode: "random" | "selected";
  categoryId: number | null;
  difficulty: "easy" | "medium" | "hard" | "random";
};

type TriviaSettingsProps = {
  settings: TriviaBlitzSettings;
  isHost: boolean;
  hasStarted: boolean;
  updating: boolean;
  error: string;
  onSave: (settings: TriviaBlitzSettings) => void;
};

const categories = [
  { id: 9, name: "General Knowledge" },
  { id: 10, name: "Books" },
  { id: 11, name: "Film" },
  { id: 12, name: "Music" },
  { id: 14, name: "Television" },
  { id: 15, name: "Video Games" },
  { id: 16, name: "Board Games" },
  { id: 17, name: "Science & Nature" },
  { id: 18, name: "Computers" },
  { id: 19, name: "Mathematics" },
  { id: 20, name: "Mythology" },
  { id: 21, name: "Sports" },
  { id: 22, name: "Geography" },
  { id: 23, name: "History" },
  { id: 25, name: "Art" },
  { id: 27, name: "Animals" },
  { id: 28, name: "Vehicles" },
  { id: 29, name: "Comics" },
  { id: 31, name: "Japanese Anime & Manga" },
];

const difficulties = [
  { value: "random", label: "Random" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
] as const;

export default function TriviaSettings({
  settings,
  isHost,
  hasStarted,
  updating,
  error,
  onSave,
}: TriviaSettingsProps) {
  const [categoryMode, setCategoryMode] = useState(settings.categoryMode);
  const [categoryId, setCategoryId] = useState(
    settings.categoryId?.toString() ?? ""
  );
  const [difficulty, setDifficulty] = useState(settings.difficulty);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setCategoryMode(settings.categoryMode);
    setCategoryId(settings.categoryId?.toString() ?? "");
    setDifficulty(settings.difficulty);
  }, [settings]);

  const selectedCategory = categories.find(
    (category) => category.id === settings.categoryId
  );

  const selectedDifficulty =
    difficulties.find((item) => item.value === settings.difficulty)?.label ??
    "Random";

  const canSave =
    isHost &&
    !hasStarted &&
    !updating &&
    (categoryMode === "random" || categoryId !== "");

  function handleSave() {
    if (!canSave) return;

    onSave({
      categoryMode,
      categoryId:
        categoryMode === "selected" ? Number(categoryId) : null,
      difficulty,
    });
  }

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#302B34] to-surface shadow-lg shadow-black/10">
      <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-white/[0.03] sm:p-5"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-secondary">
            Trivia Blitz
          </p>
          <h3 className="mt-1 font-semibold text-foreground">
            Trivia Settings
          </h3>
          <p className="mt-1 text-xs text-muted">
            {settings.categoryMode === "random"
              ? "Random category mix"
              : selectedCategory?.name ?? "Selected category"}
            {" · "}
            {selectedDifficulty} difficulty
          </p>
        </div>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/15 text-muted">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      {expanded && (
        <div className="border-t border-white/10 p-4 sm:p-5">
          {!isHost && (
            <p className="mb-4 text-sm text-muted">
              Only the host can change Trivia Blitz settings.
            </p>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="trivia-category-mode"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Category
              </label>

              <select
                id="trivia-category-mode"
                value={categoryMode}
                onChange={(event) =>
                  setCategoryMode(
                    event.target.value as "random" | "selected"
                  )
                }
                disabled={!isHost || hasStarted || updating}
                className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent-secondary/60 focus:ring-2 focus:ring-accent-secondary/15 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="random">Random Mix</option>
                <option value="selected">Play Selected Category</option>
              </select>
            </div>

            {categoryMode === "selected" && (
              <div>
                <label
                  htmlFor="trivia-category"
                  className="mb-2 block text-sm font-semibold text-foreground"
                >
                  Choose a category
                </label>

                <select
                  id="trivia-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  disabled={!isHost || hasStarted || updating}
                  className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent-secondary/60 focus:ring-2 focus:ring-accent-secondary/15 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <option value="" disabled>
                    Select a category
                  </option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="trivia-difficulty"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Difficulty
              </label>

              <select
                id="trivia-difficulty"
                value={difficulty}
                onChange={(event) =>
                  setDifficulty(
                    event.target.value as TriviaBlitzSettings["difficulty"]
                  )
                }
                disabled={!isHost || hasStarted || updating}
                className="w-full rounded-xl border border-white/10 bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent-secondary/60 focus:ring-2 focus:ring-accent-secondary/15 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {difficulties.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {isHost && !hasStarted && (
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updating ? "Saving settings..." : "Save Settings"}
              </button>
            )}

            {hasStarted && (
              <p className="text-xs text-muted">
                Trivia settings are locked once the game starts.
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300"
              >
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

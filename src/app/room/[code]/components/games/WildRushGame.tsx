
"use client";

import { useMemo, useState } from "react";
import type {
  CardColor,
  WildRushCard,
  WildRushGameUpdate,
  WildRushPlayerState,
  Player,
} from "../../types/games";

type Room = {
  players: Player[];
};

type WildRushGameProps = {
  room: Room;
  playerId: string;
  game: WildRushGameUpdate | null;
  hand: WildRushCard[];
  playerState: WildRushPlayerState;
  error: string;
  actionPending: boolean;
  playCard: (
    cardId: string,
    options?: {
      chosenColor?: CardColor;
      targetPlayerId?: string;
    }
  ) => void;
  drawCard: () => void;
  respond: (response: "accept" | "counter") => void;
  isHost: boolean;
  restartingGame: boolean;
  restartGameError: string;
  returningToLobby: boolean;
  returnToLobbyError: string;
  restartGame: () => void;
  returnToLobby: () => void;
};

const COLORS: CardColor[] = ["blue", "red", "green", "yellow"];

const COLOR_STYLES: Record<CardColor, string> = {
  blue: "bg-blue-600",
  red: "bg-red-600",
  green: "bg-green-600",
  yellow: "bg-yellow-500",
};

const COLOR_LABELS: Record<CardColor, string> = {
  blue: "Blue",
  red: "Red",
  green: "Green",
  yellow: "Yellow",
};

function getCardLabel(card: WildRushCard): string {
  if (card.type === "number") return String(card.value);
  if (card.type === "draw-two") return "+2";

  const labels: Record<string, string> = {
    skip: "SKIP",
    swap: "SWAP",
    chaos: "CHAOS",
    reverse: "REVERSE",
    counter: "COUNTER",
    wild: "WILD",
  };

  return labels[card.type] ?? card.type.toUpperCase();
}

function getCardDescription(card: WildRushCard): string {
  const descriptions: Record<string, string> = {
    skip: "Skip the next player's turn. They may use a Counter.",
    swap: "Choose an opponent and exchange your entire hands.",
    chaos: "Everyone passes their hand to the player on their left.",
    reverse: "Reverse the direction of play.",
    "draw-two": "The next player draws two cards or stacks another +2.",
    counter: "Cancel an eligible action or penalty when targeted.",
    wild: "Choose the color that play continues with.",
  };

  return descriptions[card.type] ?? "Match the active color or number.";
}

function isCardPlayable(
  card: WildRushCard,
  game: WildRushGameUpdate,
  hand: WildRushCard[]
): boolean {
  if (game.status !== "playing") return false;

  if (game.pendingAction || game.pendingDraw > 0) {
    if (game.pendingDraw > 0) {
      return card.type === "draw-two" || card.type === "counter";
    }

    return false;
  }

  if (card.type === "wild") return true;

  if (card.type === "counter") {
    return (
      hand.length === 1 &&
      card.color === game.activeColor
    );
  }

  if (card.type === "number") {
    return (
      card.color === game.activeColor ||
      (game.currentNumber !== null &&
        card.value === game.currentNumber)
    );
  }

  return (
    card.color === game.activeColor ||
    card.type === game.currentAction
  );
}

function PlayingCard({
  card,
  selected,
  disabled,
  onClick,
}: {
  card: WildRushCard;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const isWild = card.type === "wild";
  const colorClass = card.color
    ? COLOR_STYLES[card.color]
    : "bg-[#29272D]";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      aria-label={getCardLabel(card)}
      className={`relative flex aspect-[3/4] w-[88px] shrink-0 items-center justify-center rounded-xl border-2 p-2 shadow-lg transition sm:w-[104px] ${
        isWild
          ? "border-[#9675A8] bg-[#29272D]"
          : `border-white/15 ${colorClass}`
      } ${
        selected
          ? "-translate-y-3 border-[#C7A98B] ring-2 ring-[#C7A98B]"
          : ""
      } ${
        disabled
          ? "cursor-not-allowed opacity-45"
          : onClick
            ? "cursor-pointer hover:-translate-y-1 hover:brightness-110"
            : "cursor-default"
      }`}
    >
      <span className="text-center text-xl font-extrabold leading-tight tracking-tight text-[#F2EEE7] sm:text-2xl">
        {isWild ? "WILD" : getCardLabel(card)}
      </span>
    </button>
  );
}

export default function WildRushGame({
  room,
  playerId,
  game,
  hand,
  playerState,
  error,
  actionPending,
  playCard,
  drawCard,
  respond,
  isHost,
  restartingGame,
  restartGameError,
  returningToLobby,
  returnToLobbyError,
  restartGame,
  returnToLobby,
}: WildRushGameProps) {
  const [selectedCardId, setSelectedCardId] = useState("");
  const [chosenColor, setChosenColor] = useState<CardColor | "">("");
  const [targetPlayerId, setTargetPlayerId] = useState("");

  const selectedCard = hand.find(
    (card) => card.id === selectedCardId
  );

  const currentPlayer = room.players.find(
    (player) => player.id === game?.currentPlayerId
  );

  const winner = room.players.find(
    (player) => player.id === game?.winner
  );

  const hasCounter = hand.some(
    (card) => card.type === "counter"
  );

  const hasPlayableCard = useMemo(() => {
    if (!game) return false;

    return hand.some((card) =>
      isCardPlayable(card, game, hand)
    );
  }, [game, hand]);

  const swapTargets = room.players.filter(
    (player) =>
      player.id !== playerId &&
      (game?.handCounts[player.id] ?? 0) > 1
  );

  const isMyTurn =
    game?.currentPlayerId === playerId &&
    game.status === "playing";

  const isPendingTarget =
    game?.pendingTargetId === playerId;

  function handlePlayCard() {
    if (!selectedCard || !game || actionPending) return;

    if (selectedCard.type === "wild" && !chosenColor) return;

    if (
      selectedCard.type === "swap" &&
      !targetPlayerId
    ) {
      return;
    }

    playCard(selectedCard.id, {
      chosenColor: chosenColor || undefined,
      targetPlayerId: targetPlayerId || undefined,
    });

    setSelectedCardId("");
    setChosenColor("");
    setTargetPlayerId("");
  }

  function selectCard(card: WildRushCard) {
    if (!game || !isMyTurn || actionPending) return;

    if (!isCardPlayable(card, game, hand)) return;

    setSelectedCardId((current) =>
      current === card.id ? "" : card.id
    );
    setChosenColor("");
    setTargetPlayerId("");
  }

  function renderActionControls() {
    if (!game || game.status !== "playing") return null;

    if (isPendingTarget && (game.pendingAction || game.pendingDraw > 0)) {
      return (
        <div className="mt-6 rounded-2xl border border-[#9675A8]/50 bg-[#29272D] p-5">
          <h3 className="text-xl font-bold">
            {game.pendingDraw > 0
              ? `Draw ${game.pendingDraw} cards or respond`
              : game.pendingAction === "skip"
                ? "You've been skipped!"
                : "Your hand is being challenged!"}
          </h3>

          <p className="mt-2 text-sm leading-6 text-[#B9B2BB]">
            {game.pendingDraw > 0
              ? "You can stack another +2, use a Counter, or accept the penalty."
              : "You can use a Counter to cancel this action or accept it."}
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            {game.pendingDraw > 0 && (
              <button
                type="button"
                onClick={drawCard}
                disabled={actionPending}
                className="rounded-xl bg-[#C7A98B] px-5 py-3 font-bold text-[#171719] disabled:opacity-50"
              >
                Accept and Draw {game.pendingDraw}
              </button>
            )}

            <button
              type="button"
              onClick={() => respond("counter")}
              disabled={actionPending || !hasCounter}
              className="rounded-xl border border-[#9675A8] px-5 py-3 font-semibold text-[#F4EFE8] disabled:opacity-40"
            >
              Use Counter
            </button>

            {game.pendingAction && (
              <button
                type="button"
                onClick={() => respond("accept")}
                disabled={actionPending}
                className="rounded-xl border border-white/15 px-5 py-3 font-semibold disabled:opacity-50"
              >
                Accept
              </button>
            )}
          </div>

          {!hasCounter && (
            <p className="mt-3 text-xs text-[#B9B2BB]">
              You don't have a Counter card.
            </p>
          )}
        </div>
      );
    }

    if (!isMyTurn) {
      return (
        <div className="mt-6 rounded-2xl bg-[#29272D] p-5 text-center">
          <p className="font-semibold">
            {currentPlayer
              ? `Waiting for ${currentPlayer.nickname}...`
              : "Waiting for the next player..."}
          </p>
        </div>
      );
    }

    return (
      <div className="mt-6 rounded-2xl bg-[#29272D] p-5">
        <h3 className="text-lg font-bold">Your turn</h3>
        <p className="mt-1 text-sm text-[#B9B2BB]">
          {hasPlayableCard
            ? "Select a playable card from your hand."
            : "You have no playable cards. Draw one card to end your turn."}
        </p>

        {!hasPlayableCard && (
          <button
            type="button"
            onClick={drawCard}
            disabled={actionPending}
            className="mt-4 w-full rounded-xl bg-[#C7A98B] px-5 py-3 font-bold text-[#171719] disabled:opacity-50 sm:w-auto"
          >
            Draw a Card
          </button>
        )}
      </div>
    );
  }

  if (!game) {
    return (
      <section className="mx-auto mt-12 max-w-3xl rounded-3xl border border-white/10 bg-[#29272D] p-10 text-center">
        <p className="text-5xl">🃏</p>
        <h1 className="mt-5 text-3xl font-bold">Wild Rush</h1>
        <p className="mt-3 text-[#B9B2BB]">
          Preparing the deck and dealing your cards...
        </p>
      </section>
    );
  }

  return (
    <section className="mt-10">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#B9B2BB]">
          Multiplayer card game
        </p>
        <h1 className="mt-3 text-4xl font-extrabold">Wild Rush</h1>
        <p className="mt-3 text-[#B9B2BB]">
          Match colors and numbers. Use your action cards wisely.
        </p>
      </div>

      {game.status === "finished" ? (
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-[#9675A8]/40 bg-[#29272D] p-8 text-center">
          <p className="text-6xl">🏆</p>
          <h2 className="mt-5 text-3xl font-extrabold text-[#C7A98B]">
            {game.winner === playerId
              ? "You won Wild Rush!"
              : `${winner?.nickname ?? "A player"} won!`}
          </h2>
          <p className="mt-3 text-[#B9B2BB]">
            {game.winner === playerId
              ? "You emptied your hand first. Great game!"
              : "The game is over. Better luck next round!"}
          </p>

          {isHost ? (
            <div className="mt-8">
              <button
                type="button"
                onClick={restartGame}
                disabled={restartingGame || returningToLobby}
                className="w-full rounded-xl bg-[#C7A98B] px-5 py-3 font-bold text-[#171719] disabled:opacity-50"
              >
                {restartingGame ? "Starting..." : "Play Again"}
              </button>

              {restartGameError && (
                <p className="mt-3 text-sm text-red-400">
                  {restartGameError}
                </p>
              )}

              <button
                type="button"
                onClick={returnToLobby}
                disabled={restartingGame || returningToLobby}
                className="mt-3 w-full rounded-xl border border-white/15 px-5 py-3 font-semibold disabled:opacity-50"
              >
                {returningToLobby
                  ? "Returning..."
                  : "Choose Another Game"}
              </button>

              {returnToLobbyError && (
                <p className="mt-3 text-sm text-red-400">
                  {returnToLobbyError}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-8 rounded-xl bg-[#171719] p-4 text-sm text-[#B9B2BB]">
              Waiting for the host to choose what happens next...
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#29272D] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B9B2BB]">
                Active color
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span
                  className={`h-7 w-7 rounded-full ${COLOR_STYLES[game.activeColor]}`}
                />
                <span className="text-xl font-bold">
                  {COLOR_LABELS[game.activeColor]}
                </span>
              </div>
              <p className="mt-2 text-sm text-[#B9B2BB]">
                {game.currentNumber !== null
                  ? `Current number: ${game.currentNumber}`
                  : game.currentAction
                    ? `Last action: ${getCardLabel({
                        id: "current-action",
                        color: null,
                        type: game.currentAction,
                        value: null,
                      })}`
                    : "Match the active color"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#29272D] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B9B2BB]">
                Turn direction
              </p>
              <p className="mt-3 text-2xl font-bold">
                {game.direction === 1
                  ? "Clockwise ↻"
                  : "Counterclockwise ↺"}
              </p>
              <p className="mt-2 text-sm text-[#B9B2BB]">
                {currentPlayer
                  ? `${currentPlayer.nickname}'s turn`
                  : "Waiting for player"}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-[#29272D] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#B9B2BB]">
              Players
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {game.playerIds.map((id) => {
                const player = room.players.find(
                  (item) => item.id === id
                );
                const count = game.handCounts[id] ?? 0;
                const isCurrent = id === game.currentPlayerId;

                return (
                  <div
                    key={id}
                    className={`rounded-xl border p-3 ${
                      isCurrent
                        ? "border-[#C7A98B] bg-[#C7A98B]/10"
                        : "border-white/10 bg-[#171719]"
                    }`}
                  >
                    <p className="truncate font-semibold">
                      {player?.nickname ?? "Player"}
                      {id === playerId ? " (You)" : ""}
                    </p>
                    <p className="mt-1 text-sm text-[#B9B2BB]">
                      {count} {count === 1 ? "card" : "cards"}
                    </p>
                    {isCurrent && (
                      <p className="mt-1 text-xs font-bold text-[#C7A98B]">
                        CURRENT TURN
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center gap-6 rounded-2xl border border-white/10 bg-[#222024] p-6 sm:flex-row sm:justify-center">
            <div className="text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#B9B2BB]">
                Draw pile
              </p>
              <div className="flex aspect-[3/4] w-[88px] items-center justify-center rounded-xl border-2 border-[#9675A8] bg-[#29272D] shadow-lg sm:w-[104px]">
                <span className="text-center text-lg font-bold text-[#C7A98B]">
                  WildRush
                </span>
              </div>
            </div>

            <div className="text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#B9B2BB]">
                Top discard
              </p>
              <PlayingCard card={game.topCard} />
            </div>
          </div>

          {renderActionControls()}

          <div className="mt-8 rounded-3xl border border-white/10 bg-[#29272D] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Your hand</h2>
                <p className="mt-1 text-sm text-[#B9B2BB]">
                  {hand.length} {hand.length === 1 ? "card" : "cards"}
                </p>
              </div>
              <p className="text-xs text-[#B9B2BB]">
                {isMyTurn ? "Select a card to play" : "Your cards are private"}
              </p>
            </div>

            <div className="mt-6 flex gap-3 overflow-x-auto px-2 pb-5 pt-3">
              {hand.map((card) => {
                const playable =
                  isMyTurn &&
                  isCardPlayable(card, game, hand);

                return (
                  <PlayingCard
                    key={card.id}
                    card={card}
                    selected={selectedCardId === card.id}
                    disabled={!playable || actionPending}
                    onClick={
                      playable
                        ? () => selectCard(card)
                        : undefined
                    }
                  />
                );
              })}
            </div>

            {hand.length === 0 && (
              <p className="mt-4 text-center text-sm text-[#B9B2BB]">
                Waiting for your cards...
              </p>
            )}

            {selectedCard && (
              <div className="mt-4 rounded-2xl border border-[#9675A8]/40 bg-[#171719] p-5">
                <h3 className="text-lg font-bold">
                  {getCardLabel(selectedCard)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#B9B2BB]">
                  {getCardDescription(selectedCard)}
                </p>

                {selectedCard.type === "wild" && (
                  <div className="mt-5">
                    <p className="mb-3 text-sm font-semibold">
                      Choose the next color
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setChosenColor(color)}
                          className={`rounded-xl px-3 py-3 font-bold text-white ${
                            COLOR_STYLES[color]
                          } ${
                            chosenColor === color
                              ? "ring-4 ring-[#C7A98B] ring-offset-2 ring-offset-[#171719]"
                              : ""
                          }`}
                        >
                          {COLOR_LABELS[color]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedCard.type === "swap" && (
                  <div className="mt-5">
                    <p className="mb-3 text-sm font-semibold">
                      Choose an opponent with more than one card
                    </p>
                    {swapTargets.length > 0 ? (
                      <div className="space-y-2">
                        {swapTargets.map((player) => (
                          <button
                            key={player.id}
                            type="button"
                            onClick={() =>
                              setTargetPlayerId(player.id)
                            }
                            className={`w-full rounded-xl border px-4 py-3 text-left font-semibold ${
                              targetPlayerId === player.id
                                ? "border-[#C7A98B] bg-[#C7A98B]/10"
                                : "border-white/10 bg-[#222024]"
                            }`}
                          >
                            {player.nickname} ·{" "}
                            {game.handCounts[player.id]} cards
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#B9B2BB]">
                        No eligible opponents. You cannot play Swap right now.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePlayCard}
                  disabled={
                    actionPending ||
                    (selectedCard.type === "wild" && !chosenColor) ||
                    (selectedCard.type === "swap" &&
                      (!targetPlayerId || swapTargets.length === 0))
                  }
                  className="mt-5 w-full rounded-xl bg-[#C7A98B] px-5 py-3 font-bold text-[#171719] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {actionPending ? "Playing..." : "Play Card"}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {error && (
        <p className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-center text-sm text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}

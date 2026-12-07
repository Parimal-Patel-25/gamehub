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
  blue: "bg-blue-700",
  red: "bg-red-700",
  green: "bg-green-700",
  yellow: "bg-amber-600",
};

// Hex values matching COLOR_STYLES (blue-700, red-700, green-700, amber-600)
const COLOR_HEX: Record<CardColor, string> = {
  blue: "#1D4ED8",
  red: "#B91C1C",
  green: "#15803D",
  yellow: "#D97706",
};

// Lighter tint of each color, used for the medallion rim and halo
const COLOR_RIM: Record<CardColor, string> = {
  blue: "#9DB8FF",
  red: "#FF9F9F",
  green: "#86E3A8",
  yellow: "#FFD98A",
};

// Four-color ring for the colorless Wild card
const WILD_RING = `conic-gradient(from 45deg, ${COLOR_HEX.red}, ${COLOR_HEX.yellow}, ${COLOR_HEX.green}, ${COLOR_HEX.blue}, ${COLOR_HEX.red})`;

const COLOR_LABELS: Record<CardColor, string> = {
  blue: "Blue",
  red: "Red",
  green: "Green",
  yellow: "Yellow",
};

const ACTION_NAMES: Record<string, string> = {
  skip: "Skip",
  swap: "Swap",
  chaos: "Chaos",
  reverse: "Reverse",
  "draw-two": "Draw Two",
  counter: "Counter",
  wild: "Wild",
};

// NOTE: the skip file was originally mislabeled. Make sure public/images/cards has
//   skip.png      -> the crossed-out arrow symbol
//   card-back.jpg -> the dark ornate card back
const CARD_IMAGES: Record<string, string> = {
  skip: "/images/cards/skip.png",
  swap: "/images/cards/swap.png",
  chaos: "/images/cards/chaos.png",
  reverse: "/images/cards/reverse.png",
  "draw-two": "/images/cards/draw-two.png",
  counter: "/images/cards/counter.png",
  wild: "/images/cards/wild.png",
};

const CARD_BACK_IMAGE = "/images/cards/card-back.jpg";

function getCardLabel(card: WildRushCard): string {
  if (card.type === "number") return String(card.value);
  if (card.type === "wild") return "WILD";
  return ACTION_NAMES[card.type] ?? card.type;
}

function getCardDescription(card: WildRushCard): string {
  const descriptions: Record<string, string> = {
    skip: "Skip the next player's turn. They may use a Counter to cancel it.",
    swap: "Choose an opponent and exchange your entire hands. Opponents with exactly one card are protected.",
    chaos:
      "Every player passes their entire hand to the player on their left. This happens regardless of the current direction.",
    reverse:
      "Reverse the direction of play. The next turn follows the new direction.",
    "draw-two":
      "The next player must draw two cards or stack another +2. A Counter can cancel the accumulated penalty.",
    counter:
      "Cancel an eligible Skip, Swap, or Draw Two effect when you are targeted. The active color does not change.",
    wild: "Choose Blue, Red, Green, or Yellow. That becomes the active color.",
  };

  return descriptions[card.type] ?? "Match the active color or number.";
}

function isCardPlayable(
  card: WildRushCard,
  game: WildRushGameUpdate,
  _hand: WildRushCard[]
): boolean {
  if (game.status !== "playing") return false;

  if (game.pendingAction || game.pendingDraw > 0) {
    if (game.pendingDraw > 0) {
      return card.type === "draw-two" || card.type === "counter";
    }

    return false;
  }

  if (card.type === "wild") return true;
  if (card.type === "counter") return false;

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

function CardSymbol({
  type,
  size = "h-full w-full",
}: {
  type: string;
  size?: string;
}) {
  const image = CARD_IMAGES[type];

  if (!image) return null;

  return (
    <img
      src={image}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${size} object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]`}
    />
  );
}

/**
 * Dark circular medallion with a rim in the card's color.
 * The tan/purple artwork stays readable on any card color, while the rim and halo
 * keep the color obvious. Wild gets a four-color ring, Counter a neutral purple one.
 */
function SymbolMedallion({
  type,
  color,
}: {
  type: string;
  color?: CardColor | null;
}) {
  const hex = color ? COLOR_HEX[color] : "#9675A8";
  const rim = color ? COLOR_RIM[color] : "#D9C2E6";
  const isWild = type === "wild";

  return (
    <span
      className="pointer-events-none absolute left-1/2 top-1/2 z-10 aspect-square w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full p-[3px]"
      style={{
        background: isWild
          ? WILD_RING
          : `linear-gradient(135deg, ${rim}, ${hex})`,
        boxShadow: isWild
          ? "0 0 12px 1px rgba(217,194,230,0.4), 0 3px 6px rgba(0,0,0,0.4)"
          : `0 0 12px 1px ${rim}66, 0 3px 6px rgba(0,0,0,0.4)`,
      }}
    >
      <span
        className="flex h-full w-full items-center justify-center rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 40%, #35323D 0%, #17161B 80%)",
          boxShadow: "inset 0 0 12px rgba(0,0,0,0.7)",
        }}
      >
        <CardSymbol type={type} size="h-[84%] w-[84%]" />
      </span>
    </span>
  );
}

function PlayingCard({
  card,
  selected,
  disabled,
  playable,
  onClick,
}: {
  card: WildRushCard;
  selected?: boolean;
  disabled?: boolean;
  playable?: boolean;
  onClick?: () => void;
}) {
  const isWild = card.type === "wild";
  const isCounter = card.type === "counter";
  const isSpecial = isWild || isCounter;
  const isNumber = card.type === "number";

  const colorClass = card.color
    ? COLOR_STYLES[card.color]
    : "bg-[#29272D]";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      aria-label={`${getCardLabel(card)} card. ${getCardDescription(card)}`}
      className={`group relative flex aspect-[3/4] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 p-2 shadow-[0_5px_12px_rgba(0,0,0,0.28)] transition duration-200 sm:w-[104px] sm:rounded-2xl ${
        isSpecial
          ? "border-[#B99ACB] bg-[#29272D]"
          : `border-white/15 ${colorClass}`
      } ${
        selected
          ? "-translate-y-2 border-[#F0D6B8] ring-2 ring-[#C7A98B] shadow-[0_9px_24px_rgba(199,169,139,0.3)] sm:-translate-y-3"
          : ""
      } ${
        disabled
          ? "cursor-not-allowed opacity-45"
          : !playable
            ? "cursor-pointer opacity-70 hover:opacity-100"
            : "cursor-pointer hover:-translate-y-1 hover:brightness-110 hover:shadow-[0_9px_20px_rgba(0,0,0,0.35)]"
      }`}
    >
      <span className="pointer-events-none absolute inset-[4px] rounded-lg border border-white/20 sm:inset-[6px] sm:rounded-xl" />
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/15 to-transparent" />
      <span className="pointer-events-none absolute -right-7 -top-7 h-20 w-20 rounded-full border border-white/10 sm:h-24 sm:w-24" />
      <span className="pointer-events-none absolute -bottom-8 -left-8 h-20 w-20 rounded-full border border-white/10 sm:h-24 sm:w-24" />

      {isNumber ? (
        <span className="relative z-10 flex h-full w-full items-center justify-center text-[#C9C9CC]">
          <span className="font-black tabular-nums text-[2.65rem] leading-none tracking-tight drop-shadow-[0_3px_1px_rgba(0,0,0,0.25)] sm:text-6xl">
            {card.value}
          </span>
        </span>
      ) : (
        <SymbolMedallion type={card.type} color={card.color} />
      )}
    </button>
  );
}

function SectionHeading({
  children,
  detail,
}: {
  children: React.ReactNode;
  detail?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#C7A98B] sm:text-sm">
        {children}
      </h2>
      {detail && (
        <span className="text-[10px] font-medium text-[#B9B2BB] sm:text-xs">
          {detail}
        </span>
      )}
    </div>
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

  const hasDrawTwo = hand.some(
    (card) => card.type === "draw-two"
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

  const selectedCardPlayable = Boolean(
    selectedCard &&
      game &&
      isMyTurn &&
      isCardPlayable(selectedCard, game, hand)
  );

  function handlePlayCard() {
    if (
      !selectedCard ||
      !game ||
      !selectedCardPlayable ||
      actionPending
    ) {
      return;
    }

    if (selectedCard.type === "wild" && !chosenColor) return;

    if (
      selectedCard.type === "swap" &&
      (!targetPlayerId || swapTargets.length === 0)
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
    if (actionPending) return;

    setSelectedCardId((current) =>
      current === card.id ? "" : card.id
    );
    setChosenColor("");
    setTargetPlayerId("");
  }

  function renderActionControls() {
    if (!game || game.status !== "playing") return null;

    if (
      isPendingTarget &&
      (game.pendingAction || game.pendingDraw > 0)
    ) {
      if (game.pendingDraw > 0) {
        const canRespond = hasCounter || hasDrawTwo;

        return (
          <div className="mt-3 rounded-2xl border border-[#9675A8]/50 bg-gradient-to-br from-[#302B35] to-[#211F24] p-4 shadow-lg sm:mt-6 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#9675A8]/50 bg-[#9675A8]/15 text-lg font-black text-[#DCC9E7]">
                +{game.pendingDraw}
              </div>
              <div>
                <h3 className="text-lg font-bold sm:text-xl">
                  Draw {game.pendingDraw} cards
                </h3>
                <p className="text-xs text-[#B9B2BB]">
                  A penalty is waiting for you
                </p>
              </div>
            </div>

            {canRespond ? (
              <>
                <p className="mt-3 text-sm leading-5 text-[#D0C8D1]">
                  Stack another +2, use a Counter, or accept the penalty.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {hasCounter && (
                    <button
                      type="button"
                      onClick={() => respond("counter")}
                      disabled={actionPending}
                      className="rounded-xl border border-[#B99ACB] bg-[#9675A8]/15 px-4 py-3 text-sm font-bold text-[#F4EFE8] transition hover:bg-[#9675A8]/30 disabled:opacity-40"
                    >
                      Use Counter
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={drawCard}
                    disabled={actionPending}
                    className="rounded-xl bg-[#C7A98B] px-4 py-3 text-sm font-bold text-[#171719] transition hover:brightness-110 disabled:opacity-50"
                  >
                    Accept and Draw {game.pendingDraw}
                  </button>
                </div>

                {hasCounter && (
                  <p className="mt-3 text-xs leading-5 text-[#B9B2BB]">
                    Counter cancels the entire accumulated penalty. You keep your turn and can play normally afterward.
                  </p>
                )}

                {hasDrawTwo && (
                  <p className="mt-2 text-xs text-[#B9B2BB]">
                    You can also select a +2 card from your hand to stack the penalty.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm leading-5 text-[#B9B2BB]">
                No Counter or +2 available. The penalty will be applied automatically.
              </p>
            )}
          </div>
        );
      }

      if (!hasCounter) {
        return (
          <div className="mt-3 rounded-2xl border border-[#9675A8]/50 bg-gradient-to-br from-[#302B35] to-[#211F24] p-4 shadow-lg sm:mt-6 sm:p-5">
            <h3 className="text-lg font-bold">
              {game.pendingAction === "skip"
                ? "Your turn is being skipped"
                : "Hand exchange pending"}
            </h3>
            <p className="mt-2 text-sm leading-5 text-[#B9B2BB]">
              No Counter available. This action will resolve automatically.
            </p>
          </div>
        );
      }

      return (
        <div className="mt-3 rounded-2xl border border-[#9675A8]/50 bg-gradient-to-br from-[#302B35] to-[#211F24] p-4 shadow-lg sm:mt-6 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[#B99ACB]/50 bg-[#17161B]">
              <img
                src={CARD_IMAGES.counter}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-contain p-0.5"
              />
            </div>
            <div>
              <h3 className="text-lg font-bold sm:text-xl">
                {game.pendingAction === "skip"
                  ? "You've been skipped!"
                  : "Your hand is being challenged!"}
              </h3>
              <p className="text-xs text-[#B9B2BB]">
                You have a chance to cancel this effect
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm leading-5 text-[#D0C8D1]">
            Use a Counter to cancel this action or accept it.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => respond("counter")}
              disabled={actionPending}
              className="rounded-xl border border-[#B99ACB] bg-[#9675A8]/15 px-4 py-3 text-sm font-bold text-[#F4EFE8] transition hover:bg-[#9675A8]/30 disabled:opacity-40"
            >
              Use Counter
            </button>

            <button
              type="button"
              onClick={() => respond("accept")}
              disabled={actionPending}
              className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold transition hover:bg-white/5 disabled:opacity-50"
            >
              Accept
            </button>
          </div>

          <p className="mt-3 text-xs leading-5 text-[#B9B2BB]">
            {game.pendingAction === "swap"
              ? "Counter cancels the hand exchange. Play then continues with the player after the original Swap player."
              : "Counter cancels the Skip. You keep your turn and can play a card normally."}
          </p>
        </div>
      );
    }

    if (!isMyTurn) {
      return (
        <div className="mt-3 rounded-xl border border-white/10 bg-[#29272D] px-4 py-3 text-center shadow-sm sm:mt-6 sm:p-5">
          <p className="text-sm font-semibold">
            {currentPlayer
              ? `Waiting for ${currentPlayer.nickname}...`
              : "Waiting for the next player..."}
          </p>
        </div>
      );
    }

    return (
      <div className="mt-3 rounded-xl border border-[#C7A98B]/30 bg-gradient-to-r from-[#302B35] to-[#29272D] p-4 shadow-sm sm:mt-6 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C7A98B] shadow-[0_0_10px_rgba(199,169,139,0.7)]" />
          <h3 className="font-bold text-[#F4EFE8]">Your turn</h3>
        </div>
        <p className="mt-2 text-sm leading-5 text-[#B9B2BB]">
          {hasPlayableCard
            ? "Tap a card to see what it does."
            : "You have no playable cards. Draw one card to end your turn."}
        </p>

        {!hasPlayableCard && (
          <button
            type="button"
            onClick={drawCard}
            disabled={actionPending}
            className="mt-3 w-full rounded-xl bg-[#C7A98B] px-5 py-3 font-bold text-[#171719] transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
          >
            Draw a Card
          </button>
        )}
      </div>
    );
  }

  if (!game) {
    return (
      <section className="mx-auto mt-4 max-w-3xl rounded-2xl border border-[#9675A8]/30 bg-gradient-to-br from-[#302B35] to-[#222024] p-6 text-center shadow-xl sm:mt-12 sm:rounded-3xl sm:p-10">
        <p className="text-5xl">🃏</p>
        <h1 className="mt-4 text-2xl font-black tracking-wide sm:mt-5 sm:text-3xl">
          Wild Rush
        </h1>
        <p className="mt-2 text-sm text-[#B9B2BB]">
          Preparing the deck and dealing your cards...
        </p>
      </section>
    );
  }

  return (
    <section className="mt-3 sm:mt-8">
      <div className="relative overflow-hidden rounded-2xl border border-[#9675A8]/20 bg-gradient-to-r from-[#29242E] via-[#302B35] to-[#29242E] px-4 py-4 text-center shadow-lg sm:rounded-3xl sm:py-6">
        <div className="pointer-events-none absolute -left-10 -top-16 h-32 w-32 rounded-full border border-[#C7A98B]/10" />
        <div className="pointer-events-none absolute -right-10 -bottom-16 h-32 w-32 rounded-full border border-[#C7A98B]/10" />
        <p className="relative text-[9px] font-bold uppercase tracking-[0.35em] text-[#C7A98B] sm:text-[10px]">
          The card game
        </p>
        <h1 className="relative mt-1 text-3xl font-black tracking-wide text-[#F4EFE8] sm:text-4xl">
          Wild <span className="text-[#C7A98B]">Rush</span>
        </h1>
        <p className="relative mt-1 hidden text-sm text-[#B9B2BB] sm:block">
          Match colors and numbers. Use your action cards wisely.
        </p>
        <div className="relative mx-auto mt-3 h-px w-20 bg-gradient-to-r from-transparent via-[#C7A98B]/70 to-transparent" />
      </div>

      {game.status === "finished" ? (
        <div className="mx-auto mt-5 max-w-xl rounded-2xl border border-[#9675A8]/40 bg-gradient-to-br from-[#302B35] to-[#222024] p-5 text-center shadow-xl sm:mt-10 sm:rounded-3xl sm:p-8">
          <p className="text-5xl sm:text-6xl">🏆</p>
          <h2 className="mt-4 text-2xl font-black text-[#C7A98B] sm:mt-5 sm:text-3xl">
            {game.winner === playerId
              ? "You won Wild Rush!"
              : `${winner?.nickname ?? "A player"} won!`}
          </h2>
          <p className="mt-2 text-sm text-[#B9B2BB]">
            {game.winner === playerId
              ? "You emptied your hand first. Great game!"
              : "The game is over. Better luck next round!"}
          </p>

          {isHost ? (
            <div className="mt-6">
              <button
                type="button"
                onClick={restartGame}
                disabled={restartingGame || returningToLobby}
                className="w-full rounded-xl bg-[#C7A98B] px-5 py-3 font-bold text-[#171719] transition hover:brightness-110 disabled:opacity-50"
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
                className="mt-3 w-full rounded-xl border border-white/15 px-5 py-3 font-semibold transition hover:bg-white/5 disabled:opacity-50"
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
            <p className="mt-6 rounded-xl bg-[#171719] p-4 text-sm text-[#B9B2BB]">
              Waiting for the host to choose what happens next...
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-4">
            <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#302B35] to-[#29272D] p-3 shadow-sm sm:rounded-2xl sm:p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C7A98B] sm:text-xs">
                Active color
              </p>
              <div className="mt-2 flex items-center gap-2 sm:mt-3 sm:gap-3">
                <span
                  className={`h-5 w-5 rounded-full border-2 border-white/30 shadow-md sm:h-7 sm:w-7 ${COLOR_STYLES[game.activeColor]}`}
                />
                <span className="text-base font-black sm:text-xl">
                  {COLOR_LABELS[game.activeColor]}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#B9B2BB] sm:mt-2 sm:text-sm">
                {game.currentNumber !== null
                  ? `Number: ${game.currentNumber}`
                  : game.currentAction
                    ? `Action: ${
                        ACTION_NAMES[game.currentAction] ??
                        game.currentAction
                      }`
                    : "Match the active color"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#302B35] to-[#29272D] p-3 shadow-sm sm:rounded-2xl sm:p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C7A98B] sm:text-xs">
                Turn direction
              </p>
              <p className="mt-2 text-base font-black sm:mt-3 sm:text-2xl">
                {game.direction === 1
                  ? "Clockwise ↻"
                  : "Counterclockwise ↺"}
              </p>
              <p className="mt-1 truncate text-xs text-[#B9B2BB] sm:mt-2 sm:text-sm">
                {currentPlayer
                  ? `${currentPlayer.nickname}'s turn`
                  : "Waiting for player"}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-white/10 bg-gradient-to-br from-[#302B35] to-[#29272D] p-3 shadow-sm sm:mt-5 sm:rounded-2xl sm:p-5">
            <SectionHeading detail={`${game.playerIds.length} playing`}>
              Players
            </SectionHeading>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:grid-cols-4 sm:gap-3">
              {game.playerIds.map((id) => {
                const player = room.players.find(
                  (item) => item.id === id
                );
                const count = game.handCounts[id] ?? 0;
                const isCurrent = id === game.currentPlayerId;

                return (
                  <div
                    key={id}
                    className={`relative overflow-hidden rounded-lg border p-2 transition sm:rounded-xl sm:p-3 ${
                      isCurrent
                        ? "border-[#C7A98B] bg-[#C7A98B]/10 shadow-[0_0_14px_rgba(199,169,139,0.08)]"
                        : "border-white/10 bg-[#171719]/70"
                    }`}
                  >
                    {isCurrent && (
                      <span className="absolute inset-x-0 top-0 h-0.5 bg-[#C7A98B]" />
                    )}
                    <p className="truncate text-sm font-bold">
                      {player?.nickname ?? "Player"}
                      {id === playerId ? " (You)" : ""}
                    </p>
                    <p className="mt-1 text-xs text-[#B9B2BB]">
                      {count} {count === 1 ? "card" : "cards"}
                    </p>
                    {isCurrent && (
                      <p className="mt-1 text-[9px] font-black tracking-[0.14em] text-[#C7A98B] sm:text-[10px]">
                        CURRENT TURN
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex items-start justify-center gap-8 rounded-xl border border-white/10 bg-gradient-to-b from-[#29272D] to-[#211F24] p-3 shadow-inner sm:mt-5 sm:gap-8 sm:rounded-2xl sm:p-6">
            <div className="text-center">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#C7A98B] sm:mb-3 sm:text-xs">
                Draw pile
              </p>
              <div className="relative aspect-[3/4] w-[68px] overflow-hidden rounded-lg border-2 border-[#9675A8] shadow-[0_5px_12px_rgba(0,0,0,0.35)] sm:w-[104px] sm:rounded-xl">
                {/* card back is a 2:3 image; object-fill stretches it slightly to fit the 3:4 card so the gold frame isn't cropped */}
                <img
                  src={CARD_BACK_IMAGE}
                  alt="Wild Rush card back"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-fill"
                />
              </div>
            </div>

            <div className="text-center">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#C7A98B] sm:mb-3 sm:text-xs">
                Top discard
              </p>
              <PlayingCard card={game.topCard} />

              {game.topCard.type === "wild" && (
                <div className="mt-2 flex flex-col items-center gap-1">
                  <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#B9B2BB]">
                    Chosen color
                  </span>
                  <div className="flex items-center gap-2 rounded-full border border-[#C7A98B]/50 bg-[#29272D] px-3 py-1.5">
                    <span
                      className={`h-3 w-3 rounded-full border border-white/30 ${COLOR_STYLES[game.activeColor]}`}
                    />
                    <span className="text-xs font-bold text-[#F4EFE8]">
                      {COLOR_LABELS[game.activeColor]}
                    </span>
                  </div>
                </div>
              )}

              {game.topCard.type === "counter" && (
                <div className="mt-2 flex flex-col items-center gap-1">
                  <div className="flex items-center gap-2 rounded-full border border-[#9675A8]/60 bg-[#29272D] px-3 py-1.5">
                    <span
                      className={`h-3 w-3 rounded-full border border-white/30 ${COLOR_STYLES[game.activeColor]}`}
                    />
                    <span className="text-xs font-bold text-[#F4EFE8]">
                      {COLOR_LABELS[game.activeColor]} stays active
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {renderActionControls()}

          <div className="mt-4 overflow-hidden rounded-2xl border border-[#9675A8]/30 bg-gradient-to-br from-[#302B35] to-[#242127] p-3 shadow-lg sm:mt-7 sm:rounded-3xl sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black tracking-wide sm:text-xl">
                  Your hand
                </h2>
                <p className="text-xs text-[#B9B2BB] sm:mt-1 sm:text-sm">
                  {hand.length} {hand.length === 1 ? "card" : "cards"}
                </p>
              </div>
              <p className="text-right text-[10px] text-[#B9B2BB] sm:text-xs">
                {isMyTurn
                  ? "Tap a card for details"
                  : "Your cards are private"}
              </p>
            </div>

            <div className="mt-3 h-px bg-gradient-to-r from-transparent via-[#9675A8]/40 to-transparent sm:mt-5" />

            <div className="mt-3 flex gap-2 overflow-x-auto px-2 pb-4 pt-3 sm:mt-5 sm:gap-3 sm:pb-5">
              {hand.map((card) => {
                const playable =
                  isMyTurn &&
                  isCardPlayable(card, game, hand);

                return (
                  <PlayingCard
                    key={card.id}
                    card={card}
                    selected={selectedCardId === card.id}
                    playable={playable}
                    disabled={actionPending}
                    onClick={() => selectCard(card)}
                  />
                );
              })}
            </div>

            {hand.length === 0 && (
              <p className="mt-3 text-center text-sm text-[#B9B2BB]">
                Waiting for your cards...
              </p>
            )}

            {selectedCard && (
              <div className="mt-2 rounded-xl border border-[#9675A8]/40 bg-[#171719]/80 p-4 shadow-inner sm:mt-4 sm:rounded-2xl sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-black tracking-wide sm:text-lg">
                    {getCardLabel(selectedCard)}
                  </h3>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B9B2BB]">
                    {selectedCard.color
                      ? COLOR_LABELS[selectedCard.color]
                      : selectedCard.type === "counter"
                        ? "Colorless"
                        : "Wild"}
                  </span>
                </div>

                <p className="mt-2 text-sm leading-5 text-[#B9B2BB] sm:leading-6">
                  {getCardDescription(selectedCard)}
                </p>

                {selectedCard.type === "wild" && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-semibold">
                      Choose the next color
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setChosenColor(color)}
                          className={`rounded-xl px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 ${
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
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-semibold">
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
                            className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                              targetPlayerId === player.id
                                ? "border-[#C7A98B] bg-[#C7A98B]/10"
                                : "border-white/10 bg-[#222024] hover:bg-white/5"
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

                {selectedCardPlayable ? (
                  <button
                    type="button"
                    onClick={handlePlayCard}
                    disabled={
                      actionPending ||
                      (selectedCard.type === "wild" && !chosenColor) ||
                      (selectedCard.type === "swap" &&
                        (!targetPlayerId || swapTargets.length === 0))
                    }
                    className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#D5B99D] to-[#C7A98B] px-5 py-3 font-black tracking-wide text-[#171719] shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {actionPending ? "Playing..." : "Play Card"}
                  </button>
                ) : (
                  <p className="mt-3 text-xs text-[#B9B2BB]">
                    {isMyTurn
                      ? "This card cannot be played right now."
                      : "You can inspect your cards while waiting for your turn."}
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-center text-sm text-red-300 sm:mt-5 sm:p-4">
          {error}
        </p>
      )}
    </section>
  );
}
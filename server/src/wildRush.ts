
import type { Room } from "./types";

export type CardColor = "blue" | "red" | "green" | "yellow";

export type CardType =
  | "number"
  | "skip"
  | "swap"
  | "chaos"
  | "reverse"
  | "draw-two"
  | "counter"
  | "wild";

export type WildRushCard = {
  id: string;
  color: CardColor | null;
  type: CardType;
  value: number | null;
};

export type WildRushGameState = {
  roomCode: string;
  playerIds: string[];
  hands: Record<string, WildRushCard[]>;
  drawPile: WildRushCard[];
  discardPile: WildRushCard[];
  activeColor: CardColor;
  currentNumber: number | null;
  currentAction: CardType | null;
  currentPlayerIndex: number;
  direction: 1 | -1;
  pendingDraw: number;
  pendingTargetId: string | null;
  pendingAction: "skip" | "swap" | null;
  pendingSourceId: string | null;
  winner: string | null;
  status: "playing" | "finished";
};

export type WildRushPrivateInfo = {
  hand: WildRushCard[];
};

export type WildRushPublicState = {
  playerIds: string[];
  handCounts: Record<string, number>;
  topCard: WildRushCard;
  activeColor: CardColor;
  currentNumber: number | null;
  currentAction: CardType | null;
  currentPlayerId: string;
  direction: 1 | -1;
  pendingDraw: number;
  pendingTargetId: string | null;
  pendingAction: "skip" | "swap" | null;
  winner: string | null;
  status: "playing" | "finished";
};

export type WildRushActionResult =
  | { success: true; game: WildRushGameState }
  | { success: false; error: string };

export const wildRushGames = new Map<string, WildRushGameState>();

const COLORS: CardColor[] = ["blue", "red", "green", "yellow"];

function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function createDeck(): WildRushCard[] {
  const deck: WildRushCard[] = [];
  let id = 0;

  for (const color of COLORS) {
    for (let value = 1; value <= 9; value++) {
      for (let copy = 0; copy < 2; copy++) {
        deck.push({
          id: `card-${id++}`,
          color,
          type: "number",
          value,
        });
      }
    }

    const actions: CardType[] = [
      "skip",
      "swap",
      "chaos",
      "reverse",
      "draw-two",
    ];

    for (const type of actions) {
      for (let copy = 0; copy < 2; copy++) {
        deck.push({
          id: `card-${id++}`,
          color,
          type,
          value: null,
        });
      }
    }
  }

  for (let copy = 0; copy < 8; copy++) {
    deck.push({
      id: `card-${id++}`,
      color: null,
      type: "counter",
      value: null,
    });
  }

  for (let copy = 0; copy < 8; copy++) {
    deck.push({
      id: `card-${id++}`,
      color: null,
      type: "wild",
      value: null,
    });
  }

  return shuffle(deck);
}

function getNextIndex(
  currentIndex: number,
  direction: 1 | -1,
  playerCount: number,
  steps = 1
): number {
  return (
    (currentIndex + direction * steps + playerCount * steps) %
    playerCount
  );
}

function getCurrentPlayer(game: WildRushGameState): string {
  return game.playerIds[game.currentPlayerIndex];
}

function refillDrawPile(game: WildRushGameState): void {
  if (game.drawPile.length > 0 || game.discardPile.length <= 1) {
    return;
  }

  const topCard = game.discardPile.pop();

  if (!topCard) return;

  game.drawPile = shuffle(game.discardPile);
  game.discardPile = [topCard];
}

function drawCards(
  game: WildRushGameState,
  playerId: string,
  amount: number
): number {
  const hand = game.hands[playerId];

  if (!hand) return 0;

  let drawn = 0;

  for (let i = 0; i < amount; i++) {
    refillDrawPile(game);

    const card = game.drawPile.pop();

    if (!card) break;

    hand.push(card);
    drawn++;
  }

  return drawn;
}

function advanceTurn(game: WildRushGameState, steps = 1): void {
  game.currentPlayerIndex = getNextIndex(
    game.currentPlayerIndex,
    game.direction,
    game.playerIds.length,
    steps
  );
}

function isMatchingCard(
  card: WildRushCard,
  game: WildRushGameState
): boolean {
  if (card.type === "wild" || card.type === "counter") return true;

  if (card.color === game.activeColor) return true;

  if (
    card.type === "number" &&
    card.value === game.currentNumber
  ) {
    return true;
  }

  if (
    card.type !== "number" &&
    card.type === game.currentAction
  ) {
    return true;
  }

  return false;
}

function hasPlayableCard(
  hand: WildRushCard[],
  game: WildRushGameState
): boolean {
  return hand.some((card) => isMatchingCard(card, game));
}

function updateActiveCard(
  game: WildRushGameState,
  card: WildRushCard
): void {
  if (card.color) {
    game.activeColor = card.color;
  }

  game.currentNumber = card.type === "number" ? card.value : null;

  game.currentAction =
    card.type === "number" || card.type === "wild"
      ? null
      : card.type;
}

function clearPendingAction(game: WildRushGameState): void {
  game.pendingDraw = 0;
  game.pendingTargetId = null;
  game.pendingAction = null;
  game.pendingSourceId = null;
}

function finishGame(game: WildRushGameState, playerId: string): void {
  game.winner = playerId;
  game.status = "finished";
  clearPendingAction(game);
}

function findPlayerIndex(
  game: WildRushGameState,
  playerId: string
): number {
  return game.playerIds.indexOf(playerId);
}

function hasCounter(hand: WildRushCard[]): boolean {
  return hand.some((card) => card.type === "counter");
}

function hasDrawTwo(hand: WildRushCard[]): boolean {
  return hand.some((card) => card.type === "draw-two");
}

function resolveAcceptedSkip(game: WildRushGameState): void {
  clearPendingAction(game);
  advanceTurn(game);
}

function resolveAcceptedSwap(game: WildRushGameState): void {
  const sourceId = game.pendingSourceId;
  const targetId = game.pendingTargetId;

  if (
    !sourceId ||
    !targetId ||
    !game.hands[sourceId] ||
    !game.hands[targetId]
  ) {
    return;
  }

  const sourceIndex = findPlayerIndex(game, sourceId);
  const sourceHand = game.hands[sourceId];

  game.hands[sourceId] = game.hands[targetId];
  game.hands[targetId] = sourceHand;

  clearPendingAction(game);

  game.currentPlayerIndex = sourceIndex;
  advanceTurn(game);
}

function resolveAcceptedDrawPenalty(game: WildRushGameState): void {
  const targetId = game.pendingTargetId;

  if (!targetId || !game.hands[targetId]) {
    return;
  }

  const penalty = game.pendingDraw;

  drawCards(game, targetId, penalty);
  clearPendingAction(game);
  advanceTurn(game);
}

function resolveAutomaticResponse(game: WildRushGameState): void {
  if (game.status !== "playing" || !game.pendingTargetId) {
    return;
  }

  const targetHand = game.hands[game.pendingTargetId];

  if (!targetHand) return;

  if (game.pendingAction === "skip") {
    if (!hasCounter(targetHand)) {
      resolveAcceptedSkip(game);
    }

    return;
  }

  if (game.pendingAction === "swap") {
    if (!hasCounter(targetHand)) {
      resolveAcceptedSwap(game);
    }

    return;
  }

  if (game.pendingDraw > 0) {
    if (!hasCounter(targetHand) && !hasDrawTwo(targetHand)) {
      resolveAcceptedDrawPenalty(game);
    }
  }
}

function playDefensiveCounter(
  game: WildRushGameState,
  playerId: string,
  hand: WildRushCard[],
  counterIndex: number
): WildRushActionResult {
  const canceledAction = game.pendingAction;
  const sourceId = game.pendingSourceId;

  const [counter] = hand.splice(counterIndex, 1);

  game.discardPile.push(counter);

  if (hand.length === 0) {
    finishGame(game, playerId);
    return { success: true, game };
  }

  clearPendingAction(game);

  // Counter cancels the pending effect.
  // The active color remains unchanged.
  game.currentAction = null;
  game.currentNumber = null;

  if (canceledAction === "swap" && sourceId) {
    // A canceled Swap does not give the Counter player another turn.
    // Continue with the player after the original Swap player.
    game.currentPlayerIndex = findPlayerIndex(game, sourceId);
    advanceTurn(game);
  }

  // For Skip and Draw Two, the Counter player gets their normal turn.
  return { success: true, game };
}

export function startWildRushGame(room: Room): WildRushGameState {
  const playerIds = shuffle(room.players.map((player) => player.id));
  const deck = createDeck();

  const hands: Record<string, WildRushCard[]> = {};

  for (const playerId of playerIds) {
    hands[playerId] = deck.splice(0, 7);
  }

  const startingCardIndex = deck.findIndex(
    (card) => card.type === "number"
  );

  const [startingCard] = deck.splice(startingCardIndex, 1);

  const game: WildRushGameState = {
    roomCode: room.code,
    playerIds,
    hands,
    drawPile: deck,
    discardPile: [startingCard],
    activeColor: startingCard.color!,
    currentNumber: startingCard.value,
    currentAction: null,
    currentPlayerIndex: 0,
    direction: 1,
    pendingDraw: 0,
    pendingTargetId: null,
    pendingAction: null,
    pendingSourceId: null,
    winner: null,
    status: "playing",
  };

  wildRushGames.set(room.code, game);

  return game;
}

export function getWildRushPrivateInfo(
  roomCode: string,
  playerId: string
): WildRushPrivateInfo | null {
  const game = wildRushGames.get(roomCode);

  if (!game || !game.hands[playerId]) return null;

  return {
    hand: game.hands[playerId],
  };
}

export function getWildRushPublicState(
  roomCode: string
): WildRushPublicState | null {
  const game = wildRushGames.get(roomCode);

  if (!game) return null;

  const topCard = game.discardPile[game.discardPile.length - 1];

  if (!topCard) return null;

  return {
    playerIds: game.playerIds,
    handCounts: Object.fromEntries(
      game.playerIds.map((id) => [id, game.hands[id].length])
    ),
    topCard,
    activeColor: game.activeColor,
    currentNumber: game.currentNumber,
    currentAction: game.currentAction,
    currentPlayerId: getCurrentPlayer(game),
    direction: game.direction,
    pendingDraw: game.pendingDraw,
    pendingTargetId: game.pendingTargetId,
    pendingAction: game.pendingAction,
    winner: game.winner,
    status: game.status,
  };
}

export function playWildRushCard(
  roomCode: string,
  playerId: string,
  cardId: string,
  options?: {
    chosenColor?: CardColor;
    targetPlayerId?: string;
  }
): WildRushActionResult {
  const game = wildRushGames.get(roomCode);

  if (!game || game.status !== "playing") {
    return { success: false, error: "Game is not active." };
  }

  if (getCurrentPlayer(game) !== playerId) {
    return { success: false, error: "It is not your turn." };
  }

  if (game.pendingAction) {
    return {
      success: false,
      error: "Resolve the pending action before playing a card.",
    };
  }

  if (
    game.pendingDraw > 0 &&
    game.pendingTargetId !== playerId
  ) {
    return {
      success: false,
      error: "You are not targeted by this penalty.",
    };
  }

  const hand = game.hands[playerId];
  const cardIndex = hand.findIndex((card) => card.id === cardId);

  if (cardIndex === -1) {
    return { success: false, error: "That card is not in your hand." };
  }

  const card = hand[cardIndex];

  if (game.pendingDraw > 0) {
    if (card.type !== "draw-two" && card.type !== "counter") {
      return {
        success: false,
        error: "You must stack a Draw Two, play Counter, or accept the penalty.",
      };
    }
  } else if (!isMatchingCard(card, game)) {
    return {
      success: false,
      error: "That card cannot be played right now.",
    };
  }

  if (card.type === "wild") {
    if (
      !options?.chosenColor ||
      !COLORS.includes(options.chosenColor)
    ) {
      return { success: false, error: "Choose a color for Wild." };
    }
  }

  if (card.type === "swap") {
    const targetId = options?.targetPlayerId;

    if (
      !targetId ||
      targetId === playerId ||
      !game.playerIds.includes(targetId)
    ) {
      return { success: false, error: "Choose a valid opponent." };
    }

    if (game.hands[targetId].length === 1) {
      return {
        success: false,
        error: "You cannot Swap with a player who has one card.",
      };
    }

    if (
      game.playerIds.every(
        (id) => id === playerId || game.hands[id].length === 1
      )
    ) {
      return {
        success: false,
        error: "There are no eligible opponents to Swap with.",
      };
    }
  }

  hand.splice(cardIndex, 1);
  game.discardPile.push(card);

  // Winning is checked before any card effect takes place.
  if (hand.length === 0) {
    finishGame(game, playerId);
    return { success: true, game };
  }

  // Counter is a normal discard card as well as a defensive card.
  // When played normally, it preserves the active color and
  // does not skip, reverse, or otherwise affect the next turn.
  if (card.type === "counter") {
    if (game.pendingDraw > 0) {
      // Defensive Counter cancels the accumulated Draw Two penalty.
      clearPendingAction(game);
      game.currentAction = null;
      game.currentNumber = null;

      // Counter player keeps the turn.
      return { success: true, game };
    }

    // Normal discard: preserve active color and pass the turn.
    game.currentNumber = null;
    game.currentAction = null;
    advanceTurn(game);

    return { success: true, game };
  }

  if (card.type === "wild") {
    game.activeColor = options!.chosenColor!;
    game.currentNumber = null;
    game.currentAction = null;
    advanceTurn(game);
    return { success: true, game };
  }

  updateActiveCard(game, card);

  switch (card.type) {
    case "number":
      advanceTurn(game);
      break;

    case "skip": {
      const targetIndex = getNextIndex(
        game.currentPlayerIndex,
        game.direction,
        game.playerIds.length
      );

      game.pendingAction = "skip";
      game.pendingSourceId = playerId;
      game.pendingTargetId = game.playerIds[targetIndex];
      game.currentPlayerIndex = targetIndex;

      resolveAutomaticResponse(game);
      break;
    }

    case "reverse":
      game.direction = game.direction === 1 ? -1 : 1;
      advanceTurn(game);
      break;

    case "draw-two": {
      game.pendingDraw += 2;

      const targetIndex = getNextIndex(
        game.currentPlayerIndex,
        game.direction,
        game.playerIds.length
      );

      game.pendingTargetId = game.playerIds[targetIndex];
      game.currentPlayerIndex = targetIndex;

      resolveAutomaticResponse(game);
      break;
    }

    case "swap": {
      const targetId = options!.targetPlayerId!;

      game.pendingAction = "swap";
      game.pendingSourceId = playerId;
      game.pendingTargetId = targetId;
      game.currentPlayerIndex = findPlayerIndex(game, targetId);

      resolveAutomaticResponse(game);
      break;
    }

    case "chaos": {
      const previousHands = game.playerIds.map(
        (id) => game.hands[id]
      );

      game.playerIds.forEach((id, index) => {
        const nextIndex = (index + 1) % game.playerIds.length;
        game.hands[id] = previousHands[nextIndex];
      });

      advanceTurn(game);
      break;
    }
  }

  return { success: true, game };
}

export function drawWildRushCard(
  roomCode: string,
  playerId: string
): WildRushActionResult {
  const game = wildRushGames.get(roomCode);

  if (!game || game.status !== "playing") {
    return { success: false, error: "Game is not active." };
  }

  if (getCurrentPlayer(game) !== playerId) {
    return { success: false, error: "It is not your turn." };
  }

  if (game.pendingAction) {
    return {
      success: false,
      error: "Respond to the pending action first.",
    };
  }

  if (game.pendingDraw > 0) {
    if (game.pendingTargetId !== playerId) {
      return {
        success: false,
        error: "You are not targeted by this penalty.",
      };
    }

    resolveAcceptedDrawPenalty(game);

    return { success: true, game };
  }

  if (hasPlayableCard(game.hands[playerId], game)) {
    return {
      success: false,
      error: "You have a playable card and cannot draw instead.",
    };
  }

  drawCards(game, playerId, 1);
  advanceTurn(game);

  return { success: true, game };
}

export function respondWildRushAction(
  roomCode: string,
  playerId: string,
  response: "accept" | "counter"
): WildRushActionResult {
  const game = wildRushGames.get(roomCode);

  if (!game || game.status !== "playing") {
    return { success: false, error: "Game is not active." };
  }

  if (game.pendingTargetId !== playerId) {
    return {
      success: false,
      error: "You are not targeted by this action.",
    };
  }

  if (getCurrentPlayer(game) !== playerId) {
    return {
      success: false,
      error: "You are not on your response turn.",
    };
  }

  const hand = game.hands[playerId];

  if (response === "counter") {
    const counterIndex = hand.findIndex(
      (card) => card.type === "counter"
    );

    if (counterIndex === -1) {
      return {
        success: false,
        error: "You need a Counter card to cancel this action.",
      };
    }

    if (game.pendingAction === "swap" && !game.pendingSourceId) {
      return {
        success: false,
        error: "The Swap action is missing its source player.",
      };
    }

    return playDefensiveCounter(
      game,
      playerId,
      hand,
      counterIndex
    );
  }

  if (game.pendingDraw > 0) {
    resolveAcceptedDrawPenalty(game);
    return { success: true, game };
  }

  if (game.pendingAction === "skip") {
    resolveAcceptedSkip(game);
    return { success: true, game };
  }

  if (game.pendingAction === "swap") {
    if (!game.pendingSourceId) {
      return {
        success: false,
        error: "The Swap action is missing its source player.",
      };
    }

    resolveAcceptedSwap(game);
    return { success: true, game };
  }

  return {
    success: false,
    error: "There is no pending action to resolve.",
  };
}

export function resetWildRushGame(roomCode: string): void {
  wildRushGames.delete(roomCode);
}

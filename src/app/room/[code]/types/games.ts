
export type Player = {
  id: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
};

export type ImpostorPrivateInfo = {
  role: "impostor" | "player";
  secretWord: string | null;
  hint: string | null;
};

export type ImpostorWinner = "players" | "impostor" | null;

export type ImpostorGameUpdate = {
  phase: "clues" | "voting" | "results";
  turnOrder?: string[];
  totalPlayers?: number;
  votesSubmitted?: number;
  voteCounts?: Record<string, number>;
  tiedPlayerIds?: string[];
  eliminatedPlayerId?: string | null;
  impostorId?: string;
  secretWord?: string;
  winner?: ImpostorWinner;
};

// Wild Rush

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

export type WildRushPrivateInfo = {
  hand: WildRushCard[];
};

export type WildRushGameUpdate = {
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

export type WildRushPlayerState = {
  isYourTurn: boolean;
  isPendingTarget: boolean;
};

export type WildRushActionResponse =
  | { success: true }
  | { success: false; error: string };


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

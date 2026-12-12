
export type Player = {
  id: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  socketId: string;
};

export type GameInfo = {
  id: string;
  name: string;
  minPlayers: number;
  maxPlayers: number;
};

export type TriviaCategoryMode = "random" | "selected";

export type TriviaDifficulty =
  | "easy"
  | "medium"
  | "hard"
  | "random";

export type TriviaBlitzSettings = {
  categoryMode: TriviaCategoryMode;
  categoryId: number | null;
  difficulty: TriviaDifficulty;
};

export type UpdateTriviaSettingsPayload = {
  categoryMode: TriviaCategoryMode;
  categoryId: number | null;
  difficulty: TriviaDifficulty;
};

export type Room = {
  code: string;
  hostId: string;
  players: Player[];
  playerLimit: number;
  isPrivate: boolean;
  createdAt: number;
  hasStarted: boolean;
  selectedGameId: string | null;
  triviaBlitzSettings: TriviaBlitzSettings;
};

export type CreateRoomPayload = {
  nickname: string;
  playerLimit: number;
};

export type JoinRoomPayload = {
  code: string;
  nickname: string;
};

export type ReconnectPayload = {
  code: string;
  playerId: string;
};

export type ReadyPayload = {
  isReady: boolean;
};

export type SelectGamePayload = {
  gameId: string;
};

export type RoomResponse =
  | { success: true; room: Room; playerId: string }
  | { success: false; error: string };

export type GetRoomResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

export type StartGameResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

export type SelectGameResponse =
  | { success: true; room: Room }
  | { success: false; error: string };

export type LeaveRoomResponse =
  | { success: true }
  | { success: false; error: string };

export type SocketData = {
  roomCode?: string;
  playerId?: string;
};


export type Player = {
  id: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
};

export type Room = {
  code: string;
  hostId: string;
  players: Player[];
  playerLimit: number;
  isPrivate: boolean;
  createdAt: number;
};

const ROOM_STORAGE_KEY = "gamebase-rooms";
const PLAYER_STORAGE_KEY = "gamebase-player-id";

function generateRoomCode(): string {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  return Array.from(
    { length: 6 },
    () => characters[Math.floor(Math.random() * characters.length)]
  ).join("");
}

function getPlayerId(): string {
  let playerId = localStorage.getItem(PLAYER_STORAGE_KEY);

  if (!playerId) {
    playerId = crypto.randomUUID();
    localStorage.setItem(PLAYER_STORAGE_KEY, playerId);
  }

  return playerId;
}

function getSavedRooms(): Room[] {
  const savedRooms = localStorage.getItem(ROOM_STORAGE_KEY);

  if (!savedRooms) {
    return [];
  }

  try {
    return JSON.parse(savedRooms) as Room[];
  } catch {
    return [];
  }
}

function saveRooms(rooms: Room[]): void {
  localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(rooms));
}

export function createRoom(nickname: string, playerLimit: number): Room {
  if (typeof window === "undefined") {
    throw new Error("Rooms can only be created in the browser.");
  }

  const playerId = getPlayerId();
  const rooms = getSavedRooms();

  let code = generateRoomCode();

  while (rooms.some((room) => room.code === code)) {
    code = generateRoomCode();
  }

  const room: Room = {
    code,
    hostId: playerId,
    players: [
      {
        id: playerId,
        nickname: nickname.trim(),
        isHost: true,
        isReady: true,
      },
    ],
    playerLimit,
    isPrivate: true,
    createdAt: Date.now(),
  };

  saveRooms([...rooms, room]);

  return room;
}

export function getPlayerIdForSession(): string {
  if (typeof window === "undefined") {
    throw new Error("Player IDs can only be accessed in the browser.");
  }

  return getPlayerId();
}

export function getRoom(code: string): Room | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rooms = getSavedRooms();

  return rooms.find((room) => room.code === code.toUpperCase()) ?? null;
}

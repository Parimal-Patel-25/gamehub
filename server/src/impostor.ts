
import type { Room } from "./types";

export type ImpostorPhase = "clues" | "voting" | "results";

export type ImpostorClue = {
  playerId: string;
  clue: string;
};

export type ImpostorWinner = "players" | "impostor" | null;

export type ImpostorGameState = {
  roomCode: string;
  secretWord: string;
  category: string;
  impostorHint: string;
  impostorId: string;
  phase: ImpostorPhase;
  turnOrder: string[];
  currentTurnIndex: number;
  clues: ImpostorClue[];
  votes: Record<string, string>;
  winner: ImpostorWinner;
  createdAt: number;
};

export type ImpostorPrivateInfo = {
  role: "impostor" | "player";
  secretWord: string | null;
  hint: string | null;
};

type WordEntry = {
  word: string;
  category: string;
  hint: string;
};

function makeEntries(
  category: string,
  entries: [string, string][]
): WordEntry[] {
  return entries.map(([word, hint]) => ({
    word,
    category,
    hint,
  }));
}

const wordBank: WordEntry[] = [
  // OBJECTS
  ...makeEntries("Objects", [
    ["Telescope", "Astronomy"],
    ["Skateboard", "Concrete"],
    ["Umbrella", "Monsoon"],
    ["Microwave", "Leftovers"],
    ["Guitar", "Campfire"],
    ["Toothbrush", "Dentist"],
    ["Lighthouse", "Harbor"],
    ["Backpack", "School"],
    ["Compass", "Adventure"],
    ["Camera", "Vacation"],
    ["Refrigerator", "Groceries"],
    ["Headphones", "Commute"],
    ["Flashlight", "Camping"],
    ["Suitcase", "Airport"],
    ["Binoculars", "Safari"],
    ["Alarm clock", "Monday"],
    ["Sunglasses", "Beach"],
    ["Keyboard", "Typing"],
    ["Hammer", "Workshop"],
    ["Scissors", "Crafts"],
    ["Mirror", "Vanity"],
    ["Wallet", "Shopping"],
    ["Candle", "Birthday"],
    ["Thermometer", "Winter"],
    ["Printer", "Homework"],
    ["Snow globe", "Souvenir"],
    ["Sewing machine", "Fashion"],
    ["Paintbrush", "Canvas"],
    ["Vending machine", "Coins"],
    ["Elevator", "Hotel"],
  ]),

  // FOOD
  ...makeEntries("Food", [
    ["Sushi", "Tokyo"],
    ["Lasagna", "Italy"],
    ["Pineapple", "Hawaii"],
    ["Pancake", "Syrup"],
    ["Chocolate", "Valentine"],
    ["Popcorn", "Cinema"],
    ["Watermelon", "Picnic"],
    ["Tacos", "Tuesday"],
    ["Spaghetti", "Meatballs"],
    ["Cheeseburger", "Diner"],
    ["Dumplings", "Steam"],
    ["Croissant", "Paris"],
    ["Guacamole", "Avocado"],
    ["Donut", "Morning"],
    ["Ice cream", "Summer"],
    ["Pretzel", "Carnival"],
    ["Burrito", "Mexico"],
    ["Waffles", "Brunch"],
    ["Ramen", "Anime"],
    ["Cupcake", "Party"],
    ["Nachos", "Stadium"],
    ["Coconut", "Island"],
    ["Pickle", "Sandwich"],
    ["Pancetta", "Pasta"],
    ["Blueberry", "Muffin"],
    ["Cheesecake", "Bakery"],
    ["Omelet", "Breakfast"],
    ["French fries", "Drive-in"],
    ["Popsicle", "Pool"],
    ["Cinnamon roll", "Bakery"],
  ]),

  // ANIMALS
  ...makeEntries("Animals", [
    ["Penguin", "Antarctica"],
    ["Kangaroo", "Australia"],
    ["Octopus", "Pirate"],
    ["Elephant", "Circus"],
    ["Giraffe", "Savanna"],
    ["Dolphin", "Aquarium"],
    ["Chameleon", "Camouflage"],
    ["Flamingo", "Pink"],
    ["Hedgehog", "Garden"],
    ["Peacock", "Royalty"],
    ["Crocodile", "Swamp"],
    ["Panda", "Bamboo"],
    ["Sloth", "Hammock"],
    ["Owl", "Wisdom"],
    ["Cheetah", "Safari"],
    ["Koala", "Eucalyptus"],
    ["Jellyfish", "Ocean"],
    ["Eagle", "Freedom"],
    ["Platypus", "Australia"],
    ["Meerkat", "Desert"],
    ["Walrus", "Arctic"],
    ["Lemur", "Madagascar"],
    ["Rhinoceros", "Savanna"],
    ["Armadillo", "Texas"],
    ["Toucan", "Jungle"],
    ["Porcupine", "Forest"],
    ["Salamander", "Pond"],
    ["Bison", "Prairie"],
    ["Orangutan", "Rainforest"],
    ["Wolf", "Moonlight"],
  ]),

  // LOCATIONS
  ...makeEntries("Locations", [
    ["Paris", "Romance"],
    ["Grand Canyon", "Arizona"],
    ["Egypt", "Desert"],
    ["Tokyo", "Neon"],
    ["New York City", "Broadway"],
    ["Amazon Rainforest", "Humidity"],
    ["Mount Everest", "Nepal"],
    ["Hawaii", "Surfing"],
    ["London", "Tea"],
    ["Venice", "Gondola"],
    ["Las Vegas", "Poker"],
    ["Antarctica", "Penguins"],
    ["Rome", "Gladiators"],
    ["Great Wall of China", "Dynasty"],
    ["Hollywood", "Celebrities"],
    ["Dubai", "Luxury"],
    ["Machu Picchu", "Incas"],
    ["Niagara Falls", "Mist"],
    ["Sydney", "Opera"],
    ["Sahara Desert", "Camels"],
    ["Mount Rushmore", "Presidents"],
    ["Iceland", "Volcanic"],
    ["The White House", "Politics"],
    ["Stonehenge", "Mystery"],
    ["Alaska", "Wilderness"],
    ["Bora Bora", "Honeymoon"],
    ["The Colosseum", "Empire"],
    ["Yellowstone", "Geysers"],
    ["Barcelona", "Architecture"],
    ["Eiffel Tower", "Picnic"],
  ]),

  // ACTIONS
  ...makeEntries("Actions", [
    ["Swimming", "Chlorine"],
    ["Negotiating", "Business"],
    ["Sneezing", "Allergies"],
    ["Dancing", "Wedding"],
    ["Whispering", "Secrets"],
    ["Juggling", "Circus"],
    ["Skateboarding", "Tricks"],
    ["Hiking", "Backpack"],
    ["Painting", "Gallery"],
    ["Sprinting", "Olympics"],
    ["Meditating", "Zen"],
    ["Cooking", "Kitchen"],
    ["Exploring", "Compass"],
    ["Climbing", "Summit"],
    ["Photographing", "Memories"],
    ["Singing", "Karaoke"],
    ["Fishing", "Patience"],
    ["Baking", "Oven"],
    ["Surfing", "California"],
    ["Acting", "Hollywood"],
    ["Camping", "Bonfire"],
    ["Gardening", "Spring"],
    ["Debating", "Politics"],
    ["Whistling", "Melody"],
    ["Sculpting", "Marble"],
    ["Inventing", "Genius"],
    ["Sneaking", "Footsteps"],
    ["Celebrating", "Confetti"],
    ["Investigating", "Detective"],
    ["Daydreaming", "Clouds"],
  ]),

  // HISTORICAL FIGURES
  ...makeEntries("Historical Figures", [
    ["Cleopatra", "Gold"],
    ["Napoleon", "France"],
    ["Abraham Lincoln", "Beard"],
    ["Julius Caesar", "Senate"],
    ["Joan of Arc", "Armor"],
    ["Albert Einstein", "Chalkboard"],
    ["George Washington", "Cherry"],
    ["William Shakespeare", "Theater"],
    ["Leonardo da Vinci", "Inventions"],
    ["Queen Victoria", "London"],
    ["Martin Luther King Jr.", "Dream"],
    ["Mahatma Gandhi", "Peace"],
    ["Amelia Earhart", "Aviation"],
    ["Winston Churchill", "Cigar"],
    ["Harriet Tubman", "Railroad"],
    ["Galileo", "Telescope"],
    ["Alexander the Great", "Macedonia"],
    ["Marie Curie", "Radiation"],
    ["Thomas Edison", "Lightbulb"],
    ["Rosa Parks", "Bus"],
    ["King Tut", "Tomb"],
    ["Marco Polo", "Silk"],
    ["Isaac Newton", "Apple"],
    ["Christopher Columbus", "Ocean"],
    ["Florence Nightingale", "Hospital"],
    ["Genghis Khan", "Mongolia"],
    ["Frida Kahlo", "Flowers"],
    ["Socrates", "Athens"],
    ["Benjamin Franklin", "Kite"],
    ["Neil Armstrong", "Moon"],
  ]),

  // FAMOUS PEOPLE
  ...makeEntries("Famous People", [
    ["Taylor Swift", "Eras"],
    ["LeBron James", "Cleveland"],
    ["Beyonce", "Destiny"],
    ["Dwayne Johnson", "Wrestling"],
    ["Rihanna", "Barbados"],
    ["Cristiano Ronaldo", "Portugal"],
    ["Lionel Messi", "Argentina"],
    ["Oprah Winfrey", "Television"],
    ["MrBeast", "Challenges"],
    ["Adele", "London"],
    ["Tom Cruise", "Stunts"],
    ["Serena Williams", "Tennis"],
    ["Billie Eilish", "Green"],
    ["Keanu Reeves", "Matrix"],
    ["Kim Kardashian", "Reality"],
    ["Michael Jordan", "Chicago"],
    ["Lady Gaga", "Costume"],
    ["Jackie Chan", "Martial"],
    ["Ed Sheeran", "Guitar"],
    ["Zendaya", "Fashion"],
    ["Gordon Ramsay", "Kitchen"],
    ["Ryan Reynolds", "Humor"],
    ["Ariana Grande", "Ponytail"],
    ["David Beckham", "England"],
    ["Miley Cyrus", "Nashville"],
    ["Snoop Dogg", "California"],
    ["Jennifer Lopez", "Bronx"],
    ["Usain Bolt", "Jamaica"],
    ["Shakira", "Colombia"],
    ["Stephen King", "Maine"],
  ]),

  // ACTIVITIES
  ...makeEntries("Activities", [
    ["Bowling", "Strikes"],
    ["Skydiving", "Altitude"],
    ["Camping", "Marshmallows"],
    ["Rock climbing", "Chalk"],
    ["Ice skating", "Winter"],
    ["Karaoke", "Microphone"],
    ["Mini golf", "Windmill"],
    ["Horseback riding", "Saddle"],
    ["Scuba diving", "Coral"],
    ["Snowboarding", "Mountain"],
    ["Bungee jumping", "Adrenaline"],
    ["Archery", "Robin Hood"],
    ["Pottery", "Clay"],
    ["Photography", "Shutter"],
    ["Birdwatching", "Binoculars"],
    ["Road tripping", "Highway"],
    ["Kite flying", "Breeze"],
    ["Sailing", "Harbor"],
    ["Roller skating", "Disco"],
    ["Paddleboarding", "Lake"],
    ["Chess", "Checkmate"],
    ["Gardening", "Soil"],
    ["Volunteering", "Community"],
    ["Fishing", "Bait"],
    ["Darts", "Pub"],
    ["Escape room", "Mystery"],
    ["Snowshoeing", "Cabin"],
    ["Billiards", "Pool"],
    ["Fencing", "Duel"],
    ["Geocaching", "Coordinates"],
  ]),

  // NATURE
  ...makeEntries("Nature", [
    ["Volcano", "Island"],
    ["Waterfall", "Rainbow"],
    ["Rainbow", "Prism"],
    ["Glacier", "Alaska"],
    ["Tornado", "Kansas"],
    ["Aurora", "Magnetism"],
    ["Earthquake", "Fault"],
    ["Coral reef", "Clownfish"],
    ["Desert", "Mirage"],
    ["Rainforest", "Canopy"],
    ["Northern lights", "Norway"],
    ["Tsunami", "Coast"],
    ["Meteor", "Crater"],
    ["Cave", "Bats"],
    ["Hot spring", "Steam"],
    ["Drought", "Harvest"],
    ["Monsoon", "India"],
    ["Mushroom", "Forest"],
    ["Sequoia", "California"],
    ["Oasis", "Caravan"],
    ["Fossil", "Museum"],
    ["Tide pool", "Starfish"],
    ["Thunderstorm", "Lightning"],
    ["Avalanche", "Skiing"],
    ["Mangrove", "Tropical"],
    ["Black hole", "Galaxy"],
    ["Comet", "Orbit"],
    ["Moonlight", "Night"],
    ["Wildfire", "Smoke"],
    ["Peninsula", "Coastline"],
  ]),

  // ENTERTAINMENT
  ...makeEntries("Entertainment", [
    ["Titanic", "Iceberg"],
    ["Minecraft", "Crafting"],
    ["Jurassic Park", "Amber"],
    ["Harry Potter", "Wand"],
    ["Star Wars", "Galaxy"],
    ["The Lion King", "Savanna"],
    ["Super Mario", "Mushroom"],
    ["Spider-Man", "Queens"],
    ["Frozen", "Snowflake"],
    ["The Avengers", "Marvel"],
    ["Stranger Things", "Bikes"],
    ["Pokémon", "Pikachu"],
    ["The Simpsons", "Springfield"],
    ["Batman", "Gotham"],
    ["Barbie", "Dreamhouse"],
    ["The Office", "Scranton"],
    ["Shrek", "Swamp"],
    ["Cinderella", "Midnight"],
    ["Jaws", "Beach"],
    ["The Matrix", "Reality"],
    ["Fortnite", "Battle"],
    ["SpongeBob SquarePants", "Bikini"],
    ["The Wizard of Oz", "Kansas"],
    ["Rocky", "Philadelphia"],
    ["The Hunger Games", "Districts"],
    ["Wednesday", "Gothic"],
    ["The Beatles", "Liverpool"],
    ["Superman", "Krypton"],
    ["The Lord of the Rings", "Mordor"],
    ["Finding Nemo", "Aquarium"],
  ]),
];

export const impostorGames = new Map<string, ImpostorGameState>();

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

export type ImpostorGameOptions = {
  firstPlayerSafe?: boolean;
};

export function startImpostorGame(
  room: Room,
  options: ImpostorGameOptions = {}
): ImpostorGameState {
  const players = room.players.map((player) => player.id);
  const turnOrder = shuffle(players);

  const possibleImpostors = options.firstPlayerSafe
    ? players.filter((playerId) => playerId !== turnOrder[0])
    : players;

  const impostorId =
    possibleImpostors[
      Math.floor(Math.random() * possibleImpostors.length)
    ];

  const selectedEntry =
    wordBank[Math.floor(Math.random() * wordBank.length)];

  const game: ImpostorGameState = {
    roomCode: room.code,
    secretWord: selectedEntry.word,
    category: selectedEntry.category,
    impostorHint: selectedEntry.hint,
    impostorId,
    phase: "clues",
    turnOrder,
    currentTurnIndex: 0,
    clues: [],
    votes: {},
    winner: null,
    createdAt: Date.now(),
  };

  impostorGames.set(room.code, game);

  return game;
}

export function getImpostorPrivateInfo(
  roomCode: string,
  playerId: string
): ImpostorPrivateInfo | null {
  const game = impostorGames.get(roomCode);

  if (!game || !game.turnOrder.includes(playerId)) {
    return null;
  }

  const isImpostor = game.impostorId === playerId;

  return {
    role: isImpostor ? "impostor" : "player",
    secretWord: isImpostor ? null : game.secretWord,
    hint: isImpostor ? game.impostorHint : null,
  };
}

export type ImpostorActionResult =
  | { success: true; game: ImpostorGameState }
  | { success: false; error: string };

export function beginImpostorVoting(
  roomCode: string
): ImpostorActionResult {
  const game = impostorGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (game.phase !== "clues") {
    return {
      success: false,
      error: "Voting has already started.",
    };
  }

  game.phase = "voting";
  game.votes = {};

  return { success: true, game };
}

export function submitImpostorVote(
  roomCode: string,
  voterId: string,
  targetPlayerId: string
): ImpostorActionResult {
  const game = impostorGames.get(roomCode);

  if (!game) {
    return { success: false, error: "Game not found." };
  }

  if (game.phase !== "voting") {
    return {
      success: false,
      error: "Voting is not currently open.",
    };
  }

  if (!game.turnOrder.includes(voterId)) {
    return {
      success: false,
      error: "You are not part of this game.",
    };
  }

  if (!game.turnOrder.includes(targetPlayerId)) {
    return {
      success: false,
      error: "That player is not part of this game.",
    };
  }

  if (voterId === targetPlayerId) {
    return {
      success: false,
      error: "You cannot vote for yourself.",
    };
  }

  if (game.votes[voterId]) {
    return {
      success: false,
      error: "You have already voted.",
    };
  }

  game.votes[voterId] = targetPlayerId;

  const allPlayersVoted =
    Object.keys(game.votes).length === game.turnOrder.length;

  if (allPlayersVoted) {
    game.phase = "results";

    const voteCounts: Record<string, number> = {};

    for (const votedPlayerId of Object.values(game.votes)) {
      voteCounts[votedPlayerId] =
        (voteCounts[votedPlayerId] ?? 0) + 1;
    }

    const highestVoteCount = Math.max(
      ...Object.values(voteCounts)
    );

    const topVotedPlayers = Object.entries(voteCounts)
      .filter(([, count]) => count === highestVoteCount)
      .map(([playerId]) => playerId);

    if (topVotedPlayers.length === 1) {
      game.winner =
        topVotedPlayers[0] === game.impostorId
          ? "players"
          : "impostor";
    } else {
      game.winner = null;
    }
  }

  return { success: true, game };
}

import type { GameModule } from "./types";
import impostorModule from "./impostor";
import triviaBlitzModule from "./triviaBlitz";
import wildRushModule from "./wildRush";
import wordTrapModule from "./wordTrap";

export const gameModules: Record<string, GameModule> = {
  [impostorModule.id]: impostorModule,
  [triviaBlitzModule.id]: triviaBlitzModule,
  [wildRushModule.id]: wildRushModule,
  [wordTrapModule.id]: wordTrapModule,
};

import type { GameModule } from "./types";
import impostorModule from "./impostor";
import wildRushModule from "./wildRush";

export const gameModules: Record<string, GameModule> = {
  [impostorModule.id]: impostorModule,
  [wildRushModule.id]: wildRushModule,
};

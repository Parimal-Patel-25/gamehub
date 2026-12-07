import type { GameModule } from "./types";
import impostorModule from "./impostor";

export const gameModules: Record<string, GameModule> = {
  [impostorModule.id]: impostorModule,
};
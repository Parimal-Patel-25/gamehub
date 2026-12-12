
import { useEffect, useState } from "react";
import { socket } from "../../../lib/socket";

export type DrawGuessMode = "classic" | "draw-pass";

export type DrawGuessSettings = {
  mode: DrawGuessMode;
  votingEnabled: boolean;
};

type SettingsResponse =
  | { success: true }
  | { success: false; error: string };

const DEFAULT_SETTINGS: DrawGuessSettings = {
  mode: "classic",
  votingEnabled: true,
};

export function useDrawGuessSettings(isHost: boolean) {
  const [settings, setSettings] =
    useState<DrawGuessSettings>(DEFAULT_SETTINGS);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function requestSettings() {
      if (!socket.connected) {
        return;
      }

      socket.emit("request-draw-guess-settings");
    }

    function handleSettingsUpdate(
      updatedSettings: DrawGuessSettings
    ) {
      setSettings(updatedSettings);
      setUpdating(false);
      setError("");
    }

    socket.on("draw-guess-settings-update", handleSettingsUpdate);
    socket.on("connect", requestSettings);

    requestSettings();

    return () => {
      socket.off("draw-guess-settings-update", handleSettingsUpdate);
      socket.off("connect", requestSettings);
    };
  }, []);

  function updateSettings(nextSettings: DrawGuessSettings) {
    if (!socket.connected || !isHost || updating) {
      return;
    }

    setError("");
    setUpdating(true);

    socket.timeout(5000).emit(
      "set-draw-guess-settings",
      nextSettings,
      (timeoutError: Error | null, response?: SettingsResponse) => {
        setUpdating(false);

        if (timeoutError || !response) {
          setError("The server did not respond. Please try again.");
          return;
        }

        if (!response.success) {
          setError(response.error);
        }
      }
    );
  }

  return {
    drawGuessSettings: settings,
    updatingDrawGuessSettings: updating,
    drawGuessSettingsError: error,
    updateDrawGuessSettings: updateSettings,
  };
}

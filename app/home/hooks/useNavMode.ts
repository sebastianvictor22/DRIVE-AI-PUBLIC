import { useState } from "react";
import type { MutableRefObject } from "react";

export type NavCameraState = "following" | "freeLook";

interface Options {
  snapSheetTo: (progress: 0 | 0.5 | 1, focusInput?: boolean) => void;
  hasInteractedRef: MutableRefObject<boolean>;
}

export function useNavMode({ snapSheetTo, hasInteractedRef }: Options) {
  const [navMode, setNavMode] = useState(false);
  const [cameraState, setCameraState] = useState<NavCameraState>("following");

  function enterNavMode() {
    hasInteractedRef.current = true;
    setNavMode(true);
    setCameraState("following");
    snapSheetTo(0);
  }

  function exitNavMode() {
    setNavMode(false);
    setCameraState("following"); // reset for next entry
  }

  // Called by MapLayer when a user pan/rotate gesture is detected.
  // Pauses the GPS camera follow-loop so the user can explore freely.
  function enterFreeLook() {
    if (navMode) setCameraState("freeLook");
  }

  // Called by the Recenter button. Re-activates the GPS follow-loop.
  function returnToFollow() {
    setCameraState("following");
  }

  return { navMode, enterNavMode, exitNavMode, cameraState, enterFreeLook, returnToFollow };
}

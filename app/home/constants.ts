import { Dimensions } from "react-native";
import type { RecordingState } from "@/lib/voice";

export const SCREEN_WIDTH = Dimensions.get("window").width;
export const SCREEN_HEIGHT = Dimensions.get("window").height;
export const CARD_SIZE = Math.round(SCREEN_WIDTH * 0.58);
export const INPUT_EXPANDED_HEIGHT = 64;
export const SHEET_DRAG_DISTANCE = 96;
export const COLLAPSED_SHEET_VISIBLE = 68;
export const COLLAPSED_SHEET_VISIBLE_NAV = 130; // with ETA bar in nav mode

export const SUGGESTIONS = [
  "Find me a quiet coffee shop",
  "Drive me home",
  "Avoid traffic on the A1",
];

export const STATUS_LABEL: Record<RecordingState, string> = {
  idle: "Tap to speak",
  recording: "Listening...",
  processing: "Processing...",
  error: "Try again",
};

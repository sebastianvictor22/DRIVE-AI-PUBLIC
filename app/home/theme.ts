export interface Theme {
  bg: string;
  alt: string;
  input: string;
  inputAlt: string;
  altTrans: string;
  altTransStrong: string;
  overlay: string;
  speedBadgeBg: string;
  text: string;
  sub: string;
  muted: string;
  faint: string;
  border: string;
  borderStrong: string;
  hairline: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  accentSoftStrong: string;
  accentBorder: string;
  accentDot: string;
  accentBubble: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  mapPaper: string;
  mapRoad: string;
  statusBarStyle: "light" | "dark";
  locationDot: string;
  blurTint: "light" | "dark";
}

export const LIGHT: Theme = {
  bg:              "#F7F4FB",
  alt:             "#FFFFFF",
  input:           "#F1ECFA",
  inputAlt:        "#EDE5F8",
  altTrans:        "rgba(255,255,255,0.85)",
  altTransStrong:  "rgba(255,255,255,0.94)",
  overlay:         "rgba(247,244,251,0.78)",
  speedBadgeBg:    "rgba(255,255,255,0.92)",
  text:            "#1A1020",
  sub:             "rgba(26,16,32,0.62)",
  muted:           "rgba(26,16,32,0.42)",
  faint:           "rgba(26,16,32,0.28)",
  border:          "rgba(20,10,30,0.07)",
  borderStrong:    "rgba(20,10,30,0.12)",
  hairline:        "rgba(20,10,30,0.06)",
  accent:          "#8B5CF6",
  accentInk:       "#FFFFFF",
  accentSoft:      "rgba(139,92,246,0.10)",
  accentSoftStrong:"rgba(139,92,246,0.18)",
  accentBorder:    "rgba(139,92,246,0.32)",
  accentDot:       "rgba(139,92,246,0.55)",
  accentBubble:    "#8B5CF6",
  success:         "#0E9F6E",
  successSoft:     "rgba(14,159,110,0.30)",
  danger:          "#DC2626",
  dangerSoft:      "rgba(220,38,38,0.08)",
  dangerBorder:    "rgba(220,38,38,0.25)",
  mapPaper:        "#EFE9DC",
  mapRoad:         "#DAD2BD",
  statusBarStyle:  "dark",
  locationDot:     "#5B9CFF",
  blurTint:        "light",
};

export const DARK: Theme = {
  bg:              "#0A0710",
  alt:             "#15121C",
  input:           "#1A1525",
  inputAlt:        "#1E172B",
  altTrans:        "rgba(22,17,31,0.72)",
  altTransStrong:  "rgba(22,17,31,0.82)",
  overlay:         "rgba(10,8,16,0.78)",
  speedBadgeBg:    "rgba(10,10,11,0.88)",
  text:            "#F4F0FA",
  sub:             "rgba(244,240,250,0.62)",
  muted:           "rgba(244,240,250,0.42)",
  faint:           "rgba(244,240,250,0.28)",
  border:          "rgba(255,255,255,0.08)",
  borderStrong:    "rgba(255,255,255,0.14)",
  hairline:        "rgba(255,255,255,0.06)",
  accent:          "#8B5CF6",
  accentInk:       "#0A0710",
  accentSoft:      "rgba(139,92,246,0.14)",
  accentSoftStrong:"rgba(139,92,246,0.22)",
  accentBorder:    "rgba(139,92,246,0.32)",
  accentDot:       "rgba(139,92,246,0.45)",
  accentBubble:    "#8B5CF6",
  success:         "#6EE7B7",
  successSoft:     "rgba(110,231,183,0.30)",
  danger:          "#EF4444",
  dangerSoft:      "rgba(239,68,68,0.10)",
  dangerBorder:    "rgba(239,68,68,0.28)",
  mapPaper:        "#15131A",
  mapRoad:         "#2A2330",
  statusBarStyle:  "light",
  locationDot:     "#5B9CFF",
  blurTint:        "dark",
};

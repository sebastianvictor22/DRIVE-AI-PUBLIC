/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Brand
        accent: {
          DEFAULT: "#8B5CF6",
          hover: "#7C3AED",
        },
        // Brand scale
        brand: {
          DEFAULT: "#8B5CF6",
          ink:     "#FFFFFF",
          50:      "#F5F1FE",
          100:     "#EBE3FD",
          200:     "#D6C7FB",
          300:     "#B79CF7",
          400:     "#9E7AF1",
          500:     "#8B5CF6",
          600:     "#7C3AED",
          700:     "#6D28D9",
        },
        // Dark mode
        dark: {
          bg:      "#0A0A0B",
          surface: "#1A1525",
          border:  "#2D2640",
          text:    "#F5F5F7",
          muted:   "#8E8E93",
          // Extended tokens
          alt:          "#15121C",
          input:        "#1A1525",
          sub:          "rgba(244,240,250,0.62)",
          faint:        "rgba(244,240,250,0.28)",
          "border-strong": "rgba(255,255,255,0.14)",
          "map-paper": "#15131A",
          "map-road":  "#2A2330",
          success:     "#6EE7B7",
          danger:      "#EF4444",
        },
        // Light mode
        light: {
          bg:      "#FFFFFF",
          surface: "#F5F5F7",
          border:  "#E5E5EA",
          text:    "#0A0A0B",
          muted:   "#6B6B70",
          // Extended tokens
          alt:          "#FFFFFF",
          input:        "#F1ECFA",
          sub:          "rgba(26,16,32,0.62)",
          faint:        "rgba(26,16,32,0.28)",
          "border-strong": "rgba(20,10,30,0.12)",
          "map-paper": "#EFE9DC",
          "map-road":  "#DAD2BD",
          success:     "#0E9F6E",
          danger:      "#DC2626",
        },
        // Semantic
        error: {
          DEFAULT: "#EF4444",
          light: "#DC2626",
        },
      },
      fontFamily: {
        sans:     ["Inter_400Regular"],
        medium:   ["Inter_500Medium"],
        semibold: ["Inter_600SemiBold"],
        onest: ["Onest_500Medium", "Onest", "system-ui", "sans-serif"],
        "onest-semibold": ["Onest_600SemiBold", "Onest", "system-ui", "sans-serif"],
        "onest-bold":     ["Onest_700Bold",     "Onest", "system-ui", "sans-serif"],
        "onest-black":    ["Onest_800ExtraBold","Onest", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "20px",
        pill: "9999px",
      },
      boxShadow: {
        "light-card":  "0 1px 2px rgba(20,10,30,0.04), 0 4px 12px -4px rgba(20,10,30,0.06)",
        "light-pop":   "0 8px 24px -8px rgba(20,10,30,0.12)",
        "light-brand": "0 12px 28px -8px rgba(139,92,246,0.45)",
      },
    },
  },
  plugins: [],
};

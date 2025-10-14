import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // FarmQuest Primary - Binance Yellow
        primary: {
          50: "#fffdf0",
          100: "#fffae0",
          200: "#fff4c2",
          300: "#ffeb94",
          400: "#ffdd5c",
          500: "#F0B90B", // Binance Yellow
          600: "#d4a009",
          700: "#b8870a",
          800: "#9c6f0e",
          900: "#805a0f",
        },
        // FarmQuest Secondary - Emerald Green
        emerald: {
          50: "#ecfdf5",
          100: "#d1fae5",
          200: "#a7f3d0",
          300: "#6ee7b7",
          400: "#34d399",
          500: "#2ECC71", // Main emerald
          600: "#059669",
          700: "#047857",
          800: "#065f46",
          900: "#064e3b",
        },
        // RPG Zone Colors
        zone: {
          green: "#2ECC71", // Green Pastures
          mystic: "#9B59B6", // Mystic Forest
          dragon: "#E74C3C", // Dragon's Valley
          castle: "#34495E", // Future zones
        },
        // Medieval/Fantasy Palette
        medieval: {
          gold: "#F1C40F",
          bronze: "#CD7F32",
          silver: "#C0C0C0",
          copper: "#B87333",
          stone: "#2C3E50",
          parchment: "#F5E6D3",
          ink: "#1A1A1A",
        },
        // Rarity Colors
        rarity: {
          common: "#95A5A6", // Gray
          rare: "#3498DB", // Blue
          epic: "#9B59B6", // Purple
          legendary: "#F39C12", // Gold
        },
        // Status Colors
        success: "#27AE60",
        warning: "#F39C12",
        danger: "#E74C3C",
        info: "#3498DB",
      },
      fontFamily: {
        // Medieval/Fantasy fonts
        medieval: ['"Cinzel"', '"Times New Roman"', "serif"],
        pixel: ['"Press Start 2P"', "monospace"],
        fantasy: ['"MedievalSharp"', '"Cinzel"', "serif"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "bounce-slow": "bounce 2s infinite",
        float: "float 3s ease-in-out infinite",
        glow: "glow 2s ease-in-out infinite alternate",
        shimmer: "shimmer 2s linear infinite",
        "coin-flip": "coinFlip 1s ease-in-out",
        "level-up": "levelUp 0.8s ease-out",
        "xp-gain": "xpGain 1.5s ease-out",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        glow: {
          "0%": { boxShadow: "0 0 5px currentColor" },
          "100%": { boxShadow: "0 0 20px currentColor, 0 0 30px currentColor" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        coinFlip: {
          "0%": { transform: "rotateY(0deg)" },
          "50%": { transform: "rotateY(90deg)" },
          "100%": { transform: "rotateY(0deg)" },
        },
        levelUp: {
          "0%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.2)", opacity: "0.8" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        xpGain: {
          "0%": { transform: "translateY(0px)", opacity: "1" },
          "100%": { transform: "translateY(-50px)", opacity: "0" },
        },
      },
      backgroundImage: {
        "gradient-gold": "linear-gradient(135deg, #F1C40F 0%, #F39C12 100%)",
        "gradient-emerald": "linear-gradient(135deg, #2ECC71 0%, #27AE60 100%)",
        "gradient-mystic": "linear-gradient(135deg, #9B59B6 0%, #8E44AD 100%)",
        "gradient-dragon": "linear-gradient(135deg, #E74C3C 0%, #C0392B 100%)",
        parchment: "linear-gradient(135deg, #F5E6D3 0%, #E8D5B7 100%)",
        tavern: "linear-gradient(135deg, #8B4513 0%, #A0522D 50%, #CD853F 100%)",
      },
      boxShadow: {
        "glow-gold": "0 0 20px rgba(241, 196, 15, 0.5)",
        "glow-emerald": "0 0 20px rgba(46, 204, 113, 0.5)",
        "glow-mystic": "0 0 20px rgba(155, 89, 182, 0.5)",
        "glow-dragon": "0 0 20px rgba(231, 76, 60, 0.5)",
        medieval: "0 4px 8px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
        "inset-medieval": "inset 0 2px 4px rgba(0, 0, 0, 0.3)",
      },
      borderRadius: {
        medieval: "0.375rem",
        scroll: "1rem 0.25rem",
      },
      spacing: {
        "18": "4.5rem",
        "88": "22rem",
        "128": "32rem",
      },
      zIndex: {
        "60": "60",
        "70": "70",
        "80": "80",
        "90": "90",
        "100": "100",
      },
    },
  },
  plugins: [
    // Custom plugin for RPG-style utilities
    function ({
      addUtilities,
    }: {
      addUtilities: (utilities: Record<string, Record<string, string>>) => void;
    }) {
      const newUtilities = {
        ".text-glow": {
          textShadow: "0 0 10px currentColor",
        },
        ".text-glow-strong": {
          textShadow: "0 0 20px currentColor, 0 0 30px currentColor",
        },
        ".border-medieval": {
          border: "2px solid",
          borderImageSource: "linear-gradient(45deg, #8B4513, #CD853F, #8B4513)",
          borderImageSlice: "1",
        },
        ".bg-parchment-texture": {
          backgroundColor: "#F5E6D3",
          backgroundImage: `
            radial-gradient(circle at 25% 25%, rgba(139, 69, 19, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 75% 75%, rgba(160, 82, 45, 0.1) 0%, transparent 50%)
          `,
        },
        ".pixel-border": {
          borderStyle: "solid",
          borderWidth: "2px",
          imageRendering: "pixelated",
        },
      };
      addUtilities(newUtilities);
    },
  ],
};

export default config;

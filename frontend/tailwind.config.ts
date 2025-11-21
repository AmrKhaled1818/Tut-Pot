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
        primary: {
          start: "#7C5BFF",
          end: "#B94BFF",
        },
        electric: {
          blue: "#4AC9FF",
        },
        deep: {
          navy: "#0B0F1A",
        },
        success: {
          green: "#00D68F",
        },
        fail: {
          red: "#FF5A79",
        },
        warning: {
          yellow: "#FFC657",
        },
      },
      backgroundImage: {
        "gradient-primary": "linear-gradient(135deg, #7C5BFF 0%, #B94BFF 100%)",
        "gradient-cyber": "linear-gradient(135deg, #7C5BFF 0%, #B94BFF 50%, #4AC9FF 100%)",
      },
      fontFamily: {
        sans: ["Inter", "Poppins", "system-ui", "sans-serif"],
        mono: ["Fira Code", "monospace"],
      },
      boxShadow: {
        "neon-purple": "0 0 20px rgba(124, 91, 255, 0.5), 0 0 40px rgba(185, 75, 255, 0.3)",
        "neon-blue": "0 0 20px rgba(74, 201, 255, 0.5), 0 0 40px rgba(74, 201, 255, 0.3)",
        "neon-green": "0 0 20px rgba(0, 214, 143, 0.5), 0 0 40px rgba(0, 214, 143, 0.3)",
        "glass": "0 8px 32px 0 rgba(31, 38, 135, 0.37)",
      },
      backdropBlur: {
        glass: "20px",
      },
      animation: {
        "pulse-glow": "pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 3s ease-in-out infinite",
        "shimmer": "shimmer 2s linear infinite",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 20px rgba(124, 91, 255, 0.5)" },
          "50%": { opacity: "0.8", boxShadow: "0 0 40px rgba(185, 75, 255, 0.8)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-20px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;


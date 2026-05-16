import { create } from "zustand";
import { persist } from "zustand/middleware";

const THEMES = {
  indigo: {
    50: "238 242 255", 100: "224 231 255", 200: "199 210 254",
    300: "165 180 252", 400: "129 140 248", 500: "99 102 241",
    600: "79 70 229",  700: "67 56 202",
  },
  blue: {
    50: "239 246 255", 100: "219 234 254", 200: "191 219 254",
    300: "147 197 253", 400: "96 165 250", 500: "59 130 246",
    600: "37 99 235",  700: "29 78 216",
  },
  green: {
    50: "240 253 244", 100: "220 252 231", 200: "187 247 208",
    300: "134 239 172", 400: "74 222 128", 500: "34 197 94",
    600: "22 163 74",  700: "21 128 61",
  },
  orange: {
    50: "255 247 237", 100: "255 237 213", 200: "254 215 170",
    300: "253 186 116", 400: "251 146 60", 500: "249 115 22",
    600: "234 88 12",  700: "194 65 12",
  },
  purple: {
    50: "250 245 255", 100: "243 232 255", 200: "233 213 255",
    300: "216 180 254", 400: "192 132 252", 500: "168 85 247",
    600: "147 51 234",  700: "126 34 206",
  },
  red: {
    50: "255 241 242", 100: "255 228 230", 200: "254 205 211",
    300: "253 164 175", 400: "251 113 133", 500: "244 63 94",
    600: "225 29 72",   700: "190 18 60",
  },
};

function applyTheme(name) {
  const theme = THEMES[name] || THEMES.indigo;
  const root = document.documentElement;
  Object.entries(theme).forEach(([level, value]) => {
    root.style.setProperty(`--primary-${level}`, value);
  });
}

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: "blue",
      themes: Object.keys(THEMES),
      setTheme: (name) => {
        applyTheme(name);
        set({ theme: name });
      },
      initTheme: () => {
        applyTheme(get().theme || "blue");
      },
    }),
    { name: "theme-storage" }
  )
);

export { THEMES };

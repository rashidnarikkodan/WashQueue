export interface ThemePalette {
  primary: string
  primaryForeground: string
  background: string
  foreground: string
  card: string
  cardForeground: string
  muted: string
  mutedForeground: string
  border: string
}

export interface ThemeDefinition {
  label: string
  light: ThemePalette
  dark: ThemePalette
}
export const themes = {
  violet: {
    label: "Violet",
    light: {
      primary: "111 90 228",
      primaryForeground: "255 255 255",
      background: "250 250 253",
      foreground: "26 26 30",
      card: "255 255 255",
      cardForeground: "26 26 30",
      muted: "240 240 243",
      mutedForeground: "93 93 98",
      border: "221 222 225",
    },
    dark: {
      primary: "161 151 255",
      primaryForeground: "15 15 17",
      background: "15 15 17",
      foreground: "238 238 241",
      card: "24 24 26",
      cardForeground: "238 238 241",
      muted: "33 33 35",
      mutedForeground: "164 164 167",
      border: "45 46 48",
    },
  },
  blue: {
    label: "Blue",
    light: {
      primary: "14 110 223",
      primaryForeground: "255 255 255",
      background: "248 250 253",
      foreground: "24 27 30",
      card: "255 255 255",
      cardForeground: "24 27 30",
      muted: "238 240 243",
      mutedForeground: "91 94 98",
      border: "220 222 225",
    },
    dark: {
      primary: "97 171 255",
      primaryForeground: "14 15 17",
      background: "14 15 17",
      foreground: "237 239 241",
      card: "23 24 26",
      cardForeground: "237 239 241",
      muted: "32 34 36",
      mutedForeground: "163 165 167",
      border: "44 46 48",
    },
  },
  emerald: {
    label: "Emerald",
    light: {
      primary: "0 129 98",
      primaryForeground: "255 255 255",
      background: "248 251 250",
      foreground: "23 28 26",
      card: "255 255 255",
      cardForeground: "23 28 26",
      muted: "238 241 240",
      mutedForeground: "89 95 93",
      border: "219 223 222",
    },
    dark: {
      primary: "79 194 163",
      primaryForeground: "14 16 15",
      background: "14 16 15",
      foreground: "236 239 238",
      card: "23 25 24",
      cardForeground: "236 239 238",
      muted: "32 34 33",
      mutedForeground: "162 165 164",
      border: "44 46 45",
    },
  },
  orange: {
    label: "Orange",
    light: {
      primary: "193 77 0",
      primaryForeground: "255 255 255",
      background: "253 249 247",
      foreground: "31 25 23",
      card: "255 255 255",
      cardForeground: "31 25 23",
      muted: "243 239 237",
      mutedForeground: "99 92 89",
      border: "225 221 219",
    },
    dark: {
      primary: "245 138 79",
      primaryForeground: "17 15 14",
      background: "17 15 14",
      foreground: "241 237 236",
      card: "26 24 22",
      cardForeground: "241 237 236",
      muted: "36 33 32",
      mutedForeground: "167 164 162",
      border: "48 45 44",
    },
  },
  rose: {
    label: "Rose",
    light: {
      primary: "200 56 126",
      primaryForeground: "255 255 255",
      background: "252 249 250",
      foreground: "30 25 27",
      card: "255 255 255",
      cardForeground: "30 25 27",
      muted: "242 239 240",
      mutedForeground: "98 92 94",
      border: "224 221 222",
    },
    dark: {
      primary: "250 121 176",
      primaryForeground: "17 15 15",
      background: "17 15 15",
      foreground: "241 237 238",
      card: "26 24 24",
      cardForeground: "241 237 238",
      muted: "35 33 34",
      mutedForeground: "167 163 165",
      border: "48 45 46",
    },
  },
  graphite: {
    label: "Graphite",
    light: {
      primary: "102 115 131",
      primaryForeground: "255 255 255",
      background: "249 250 252",
      foreground: "25 27 29",
      card: "255 255 255",
      cardForeground: "25 27 29",
      muted: "239 240 242",
      mutedForeground: "91 94 97",
      border: "221 222 224",
    },
    dark: {
      primary: "160 172 188",
      primaryForeground: "15 15 17",
      background: "15 15 17",
      foreground: "237 238 240",
      card: "23 24 26",
      cardForeground: "237 238 240",
      muted: "33 34 35",
      mutedForeground: "163 165 166",
      border: "45 46 47",
    },
  },
} as const satisfies Record<string, ThemeDefinition>

export type ThemeKey = keyof typeof themes

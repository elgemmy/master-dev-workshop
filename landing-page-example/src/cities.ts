export type City = {
  name: string;
  country: string;
  season: string;
  latitude: number;
  longitude: number;
  copy: string;
  theme: {
    background: string;
    backgroundLift: string;
    ink: string;
    accent: string;
    glow: string;
    atmosphere: string;
    sunlight: string;
    ambient: string;
    cloudOpacity: number;
    cityLightOpacity: number;
  };
};

export const CITIES: City[] = [
  {
    name: "Tokyo",
    country: "Japan",
    season: "Spring",
    latitude: 35.6762,
    longitude: 139.6503,
    copy: "The city exhales in pink light, where tradition rises and tomorrow quietly takes shape.",
    theme: {
      background: "#0c1020",
      backgroundLift: "#3f2039",
      ink: "#fff5f0",
      accent: "#ffb2c6",
      glow: "#ff6f99",
      atmosphere: "#a4b9ff",
      sunlight: "#ffd1b8",
      ambient: "#635881",
      cloudOpacity: 0.24,
      cityLightOpacity: 0.34,
    },
  },
  {
    name: "Cairo",
    country: "Egypt",
    season: "Summer",
    latitude: 30.0444,
    longitude: 31.2357,
    copy: "Light becomes architecture, casting the river, stone and sky in molten gold.",
    theme: {
      background: "#120c0a",
      backgroundLift: "#6a3118",
      ink: "#fff5de",
      accent: "#f4c76f",
      glow: "#ff9a3d",
      atmosphere: "#ffcf8a",
      sunlight: "#fff0ba",
      ambient: "#6e4e32",
      cloudOpacity: 0.12,
      cityLightOpacity: 0.12,
    },
  },
  {
    name: "Paris",
    country: "France",
    season: "Autumn",
    latitude: 48.8566,
    longitude: 2.3522,
    copy: "The afternoon folds into bronze, glass and the slow choreography of fallen leaves.",
    theme: {
      background: "#100f14",
      backgroundLift: "#4a281d",
      ink: "#f9eee2",
      accent: "#d9a269",
      glow: "#f1b86b",
      atmosphere: "#c7b2a8",
      sunlight: "#ffe3b1",
      ambient: "#62504b",
      cloudOpacity: 0.2,
      cityLightOpacity: 0.08,
    },
  },
  {
    name: "New York",
    country: "United States",
    season: "Late Autumn",
    latitude: 40.7128,
    longitude: -74.006,
    copy: "Steel catches the final coral light as the first snow edits the city into silence.",
    theme: {
      background: "#0b111b",
      backgroundLift: "#542733",
      ink: "#f8f4f1",
      accent: "#ff9b86",
      glow: "#ff705f",
      atmosphere: "#9db7d3",
      sunlight: "#ffc2a7",
      ambient: "#4b566b",
      cloudOpacity: 0.3,
      cityLightOpacity: 0.42,
    },
  },
  {
    name: "Ushuaia",
    country: "Argentina",
    season: "Deep Winter",
    latitude: -54.8019,
    longitude: -68.303,
    copy: "At the end of the continent, ice, wind and southern light move as one.",
    theme: {
      background: "#040815",
      backgroundLift: "#12304d",
      ink: "#edf9ff",
      accent: "#88e8dc",
      glow: "#57d9d5",
      atmosphere: "#6aaed0",
      sunlight: "#d5f4ef",
      ambient: "#2e506b",
      cloudOpacity: 0.42,
      cityLightOpacity: 0.58,
    },
  },
];

export const SOLAR_POSITIONS = [0.015, 0.25, 0.5, 0.75, 0.985] as const;

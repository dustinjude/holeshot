import type { HeroOutfit, SkiDef } from "../types";

// All 7 Real glTF 3D Jet Ski Models from models/
export const SKIS: SkiDef[] = [
  {
    id: "ski-miami",
    name: "Vice Carbon 310",
    model: "models/ski-miami/",
    tagline: "Matte-black & neon Miami street machine",
    price: 0,
    topSpeed: 28.5,
    accel: 19.5,
    carve: 2.55,
    boost: 1.32,
    accent: "#ff4fa3"
  },
  {
    id: "ski-blue",
    name: "Biscayne Stock 260",
    model: "models/ski-blue/",
    tagline: "Crisp handling & forgiving rough-water hull",
    price: 0,
    topSpeed: 26.8,
    accel: 18.2,
    carve: 2.75,
    boost: 1.25,
    accent: "#35e2f5"
  },
  {
    id: "ski-105",
    name: "Altamar Factory #105",
    model: "models/ski-105/",
    tagline: "Long-hull stability with razor top-end pull",
    price: 6500,
    topSpeed: 30.2,
    accel: 20.5,
    carve: 2.50,
    boost: 1.35,
    accent: "#4da6ff"
  },
  {
    id: "ski-116",
    name: "Northwake Pro #116",
    model: "models/ski-116/",
    tagline: "Camille-spec race hull built for buoy apexes",
    price: 9500,
    topSpeed: 31.4,
    accel: 21.8,
    carve: 2.85,
    boost: 1.38,
    accent: "#ff5a36"
  },
  {
    id: "green-black",
    name: "Venom 325R",
    model: "models/green-black/",
    tagline: "Supercharged hole-shot monster for midnight runs",
    price: 12000,
    topSpeed: 32.0,
    accel: 23.0,
    carve: 2.65,
    boost: 1.42,
    accent: "#42e88b"
  },
  {
    id: "ski-apex",
    name: "Apex Carbon GP",
    model: "models/ski-apex/",
    tagline: "Ultra-light carbon layup with surgical carve grip",
    price: 16500,
    topSpeed: 33.0,
    accel: 23.8,
    carve: 3.0,
    boost: 1.44,
    accent: "#ffd15c"
  },
  {
    id: "ski-viper",
    name: "Viper Open-Class",
    model: "models/ski-viper/",
    tagline: "Unrestricted 400hp offshore weapon",
    price: 24000,
    topSpeed: 34.8,
    accel: 25.2,
    carve: 2.90,
    boost: 1.50,
    accent: "#b56cff"
  }
];

// All 6 Real Rigged Player Hero Models from models/people/
export const HERO_OUTFITS: HeroOutfit[] = [
  { id: "hero-casual", name: "Dock Casual", model: "hero-casual", tag: "Street" },
  { id: "hero-club", name: "Vice Night", model: "hero-club", tag: "Club" },
  { id: "hero-race", name: "Factory Wetsuit", model: "hero-race", tag: "Pro Race" },
  { id: "hero-m2", name: "Miami Pro M2", model: "hero-m2", tag: "Racer" },
  { id: "hero-f1", name: "Miami Pro F1", model: "hero-f1", tag: "Racer" },
  { id: "hero-f2", name: "Marina Style F2", model: "hero-f2", tag: "Street" }
];

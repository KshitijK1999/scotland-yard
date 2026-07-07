import { MUMBAI } from "./mumbai.js";

export const LONDON = {
  id: "london",
  title: "London — Classic",
  mrxName: "Mr. X",
  modes: {
    taxi: { label: "Taxi", short: "Taxi", color: "#f2c200", text: "#1a1a1a", tick: "rgba(30,25,10,.75)" },
    bus: { label: "Bus", short: "Bus", color: "#2e9e44", text: "#ffffff", tick: "rgba(255,255,255,.9)" },
    underground: { label: "Underground", short: "Tube", color: "#d53a3a", text: "#ffffff", tick: "rgba(255,255,255,.9)" },
    black: { label: "Black (any / ferry)", short: "Black", color: "#111111", text: "#ffffff" },
    ferry: { label: "Ferry", short: "Ferry", color: "#27649c" },
  },
  boardBg: "#3f6f91",
  railStyle: true,
  frame: true,
  viewBox: { x: -30, y: -30, w: 1710, h: 1310 },
  decor: {
    landColor: "#ece4cf",
    landStroke: "#b9ad8e",
    landPath: "M -30,-30 L 1680,-30 L 1680,1280 L -30,1280 Z",
    greens: [],
    lakes: [
      { cx: 505, cy: 118, rx: 34, ry: 14 },   // Regent's Park boating lake
      { cx: 430, cy: 648, rx: 42, ry: 13 },   // the Serpentine
    ],
    labels: [],
    hubs: [],
    landmarks: [
      { type: "bigben", x: 700, y: 1185, scale: 1 },        // Westminster on the south Thames
      { type: "eye", x: 870, y: 975, scale: 0.9 },          // South Bank
      { type: "stpauls", x: 626, y: 1032, scale: 0.95 },    // the City
      { type: "towerbridge", x: 1002, y: 742, scale: 0.95 },// over the Thames loop
      { type: "towers", x: 1245, y: 585, scale: 0.9 },      // Canary Wharf
      { type: "ferryboat", x: 480, y: 1210, scale: 1 },
      { type: "ferryboat", x: 1520, y: 640, scale: 0.85 },
    ],
  },
  fabric: {
    seed: 3,
    parks: [
      { cx: 490, cy: 115, rx: 115, ry: 62, label: "REGENT'S PARK" },
      { cx: 132, cy: 138, rx: 48, ry: 28, label: "LORD'S" },
      { cx: 455, cy: 630, rx: 100, ry: 52, label: "HYDE PARK" },
      { cx: 250, cy: 862, rx: 52, ry: 26, label: "GREEN PARK" },
      { cx: 1470, cy: 180, rx: 55, ry: 32 },
      { cx: 1050, cy: 980, rx: 48, ry: 26 },
    ],
  },
  water: {
    // the Thames, loosely following the ferry chain 194-157-115-108
    path: "M 400,1250 L 440,1160 C 470,1100 520,1128 560,1120 C 700,1100 850,990 925,930 C 970,895 985,850 990,790 C 995,735 985,690 972,655 C 958,615 950,580 972,553 C 995,525 1050,520 1120,528 C 1220,540 1320,600 1393,638 C 1470,678 1560,650 1650,610 L 1650,690 C 1550,720 1450,715 1380,680 C 1300,640 1210,595 1130,580 C 1075,570 1030,575 1022,600 C 1015,625 1030,665 1040,700 C 1052,750 1050,815 1020,875 C 985,940 880,1030 760,1090 C 660,1140 540,1160 510,1200 L 490,1250 Z",
    labels: [{ text: "RIVER THAMES", x: 700, y: 1090, rotate: -20, size: 22 }],
  },
  flavor: { revealText: "Mr. X has been spotted!", doubleLabel: "Double move" },
  names: null, // numbers only, classic style
};

export const MAPS = { london: LONDON, mumbai: MUMBAI };
export const DEFAULT_MAP = "london";

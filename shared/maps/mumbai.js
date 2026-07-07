// Mumbai overlay for the classic board.
// IMPORTANT: this is a pure re-skin — the graph (stations, connections, tickets,
// reveal rounds) is byte-for-byte the London board, so game balance is identical.
//
// Orientation: bottom-left = South Mumbai, top = Borivali/Thane, top arc = Sanjay
// Gandhi National Park + Ghodbunder, right of the creek = Navi Mumbai.
// Water: Mumbai Harbour + Thane Creek snaking bottom-left to right edge.
// Launch (ferry) chain: Gateway of India → Ferry Wharf → Vikhroli Jetty → Retibunder.

export const MUMBAI = {
  id: "mumbai",
  title: "Mumbai Chase",
  tagline: "Navigate Mumbai. Outsmart your opponent. The city is your board.",
  mrxName: "Mr. X",
  modes: {
    taxi: { label: "Auto / Kaali-Peeli", short: "Auto", color: "#e8b400", text: "#1a1a1a", tick: "rgba(30,25,10,.75)" },
    bus: { label: "BEST Bus", short: "BEST", color: "#c62828", text: "#ffffff", tick: "rgba(255,255,255,.9)" },
    underground: { label: "Local Train", short: "Local", color: "#1e8e3e", text: "#ffffff", tick: "rgba(255,255,255,.9)" },
    black: { label: "Black (any / launch)", short: "Black", color: "#111111", text: "#ffffff" },
    ferry: { label: "Launch", short: "Launch", color: "#27a7d8" },
  },
  boardBg: "#24486b",   // the Arabian Sea (deep board-game navy)
  railStyle: true,       // two-tone ticketed route lines
  frame: true,           // navy border with gold grid references
  // procedural city fabric: building blocks, parks and trees baked onto the land
  fabric: {
    seed: 11,
    parks: [
      { cx: 230, cy: 985, rx: 46, ry: 26, label: "OVAL MAIDAN" },
      { cx: 452, cy: 712, rx: 46, ry: 30, label: "SHIVAJI PARK" },
      { cx: 632, cy: 958, rx: 36, ry: 24, label: "RANI BAUG" },
      { cx: 905, cy: 250, rx: 40, ry: 26 },
      { cx: 1490, cy: 250, rx: 44, ry: 26, label: "YEOOR HILLS" },
    ],
  },
  viewBox: { x: -70, y: -20, w: 1740, h: 1395 }, // sea to the west + open water below for the cartouche
  // vintage map decor, drawn beneath the route network
  decor: {
    landColor: "#e8dfc6",
    landStroke: "#b9a97f",
    // west coast with Backbay indent + Colaba tip; land runs to the E/NE edges
    landPath: "M 42,-20 L 1670,-20 L 1670,1270 L 620,1270 L 620,1250 L 520,1250 L 470,1210 C 400,1245 330,1252 280,1240 C 220,1252 160,1230 140,1185 C 118,1140 100,1120 78,1100 C 55,1078 40,1058 28,1040 L 20,980 C 30,940 18,900 26,860 C 34,812 16,770 30,720 C 42,672 20,630 32,580 C 44,532 24,490 34,440 C 44,392 22,350 30,300 C 38,252 20,200 30,150 C 38,105 28,50 42,-20 Z",
    greens: [
      // Sanjay Gandhi National Park (around National Park, Kanheri Caves, Yeoor)
      { path: "M 470,55 C 520,18 620,22 685,42 C 745,58 800,85 792,150 C 785,205 735,225 692,252 C 640,286 560,290 514,262 C 468,234 448,182 452,132 Z", label: { text: "SANJAY GANDHI NATIONAL PARK", x: 615, y: 172, size: 10.5 } },
      // Aarey
      { path: "M 448,250 C 480,232 520,238 538,262 C 556,288 544,318 512,328 C 480,338 450,322 442,296 Z" },
    ],
    lakes: [{ cx: 762, cy: 322, rx: 42, ry: 17 }], // Powai lake
    compass: { x: 1580, y: 1322, r: 28 },
    cartouche: { x: 15, y: 1288, w: 430, h: 86 },
    labels: [
      { text: "ARABIAN SEA", x: -32, y: 760, rotate: -90, size: 24 },
      { text: "BACK BAY", x: 90, y: 1138, rotate: -52, size: 13 },
      { text: "HARBOUR", x: 940, y: 1005, rotate: -55, size: 20 },
      { text: "THANE CREEK", x: 1225, y: 622, rotate: 17, size: 20 },
      { text: "MUMBAI HARBOUR", x: 750, y: 1340, rotate: 0, size: 22 },
    ],
    // big junctions get vintage name plates (rail network + Gateway + icons of the city)
    hubs: [1, 13, 46, 67, 74, 79, 89, 93, 111, 128, 140, 153, 163, 185, 194,
      37, 73, 76, 77, 110, 114, 121, 145, 166, 190, 192],
    // illustrated landmarks (drawn above the water, below the routes)
    landmarks: [
      { type: "gateway", x: 620, y: 1180, scale: 1.5 },     // Gateway of India in the harbour
      { type: "sealink", x: -12, y: 700, scale: 1.1 },      // Bandra–Worli Sea Link off the coast
      { type: "towers", x: 352, y: 566, scale: 0.9 },       // BKC skyline
      { type: "towers", x: 130, y: 1196, scale: 0.8 },      // Nariman Point
      { type: "palms", x: 250, y: 468, scale: 1 },          // Juhu beach
      { type: "palms", x: 42, y: 1090, scale: 0.9 },        // Girgaum Chowpatty
      { type: "palms", x: 26, y: 352, scale: 0.85 },        // Versova
      { type: "flamingos", x: 1005, y: 712, scale: 1.1 },   // Sewri flamingos in the creek
      { type: "temple", x: 300, y: 802, scale: 0.9 },       // Siddhivinayak
      { type: "ferryboat", x: 800, y: 1198, scale: 1.1 },
      { type: "ferryboat", x: 1180, y: 1330, scale: 0.9 },
    ],
  },
  // harbour + Thane creek, drawn over the land in sea colour
  water: {
    path: "M 520,1250 L 545,1160 C 555,1120 590,1085 660,1058 C 760,1020 880,970 925,930 C 960,898 985,850 990,790 C 995,735 985,690 972,655 C 958,615 950,580 972,553 C 995,525 1050,520 1120,528 C 1220,540 1320,590 1393,628 C 1470,668 1560,640 1650,600 L 1650,700 C 1550,730 1450,725 1380,690 C 1300,650 1210,600 1130,585 C 1075,575 1030,580 1022,605 C 1015,628 1030,668 1040,705 C 1052,755 1050,820 1020,880 C 985,945 900,1000 800,1040 C 720,1072 640,1105 615,1160 L 600,1250 Z",
    labels: [],
  },
  flavor: {
    revealText: "Mr. X spotted at a chai tapri!",
    doubleLabel: "Virar Fast (double move)",
  },
  names: {
    // ── Borivali / Dahisar / National Park arc (top-left → top-middle) ──
    1: "Borivali", 2: "Dahisar", 3: "Mira Road", 8: "Gorai", 9: "Kandivali",
    10: "National Park", 11: "Kanheri Caves", 18: "Charkop", 19: "Malad", 20: "Poisar",
    // ── Ghodbunder / Thane (top-right) ──
    4: "Ghodbunder", 5: "Kolshet", 6: "Kasarvadavali", 7: "Gaimukh", 12: "Yeoor",
    13: "Thane", 14: "Hiranandani Estate", 15: "Majiwada", 16: "Manpada", 17: "Kharegaon",
    23: "Upvan", 24: "Talao Pali", 26: "Vartak Nagar", 27: "Naupada", 28: "Teen Hath Naka",
    29: "Mumbra", 30: "Kopri", 40: "Mulund East", 41: "Mulund Check Naka", 42: "Dombivli",
    52: "Wagle Estate", 53: "Mulund Colony", 54: "Navghar", 55: "Vitawa", 56: "Kalyan",
    69: "Sonapur", 70: "Kannamwar Nagar", 71: "Chena Village", 89: "Mulund",
    72: "Parsik Nagar", 87: "Tagore Nagar", 88: "Godrej Colony",
    90: "Kalwa", 91: "Mumbra Bypass", 105: "Kausa", 106: "Diva", 107: "Shil Phata",
    // ── Malad / Goregaon / Aarey ──
    21: "Kurar", 22: "Dindoshi", 31: "Marve", 32: "Orlem", 33: "Pathanwadi",
    34: "Film City", 43: "Madh", 44: "Bangur Nagar", 45: "Oshiwara", 46: "Goregaon",
    47: "Aarey", 48: "SEEPZ", 57: "Versova", 58: "Lokhandwala",
    // ── Andheri / airport belt ──
    59: "Four Bungalows", 60: "Milan Subway", 61: "Amboli", 62: "Jogeshwari",
    63: "Chakala", 64: "Tunga", 65: "Mahakali Caves", 66: "Asalpha", 73: "Seven Bungalows",
    75: "Yari Road", 78: "D.N. Nagar", 79: "Andheri", 80: "Marol", 81: "Safed Pool",
    82: "Saki Naka", 98: "Vakola", 99: "Sahar", 100: "Airport",
    // ── Powai / Vikhroli / Bhandup ──
    25: "Nahur", 35: "IIT Bombay", 36: "Powai Lake", 37: "Powai", 38: "Kanjurmarg",
    39: "Bhandup", 49: "Chandivali", 50: "Hiranandani", 51: "Bhattipada",
    67: "Ghatkopar", 68: "Vikhroli", 83: "Rajawadi", 84: "Pant Nagar",
    85: "Ghatkopar East", 86: "Kanjurmarg East", 102: "Vidyavihar", 103: "Garodia Nagar",
    104: "Bhandup Pumping", 115: "Vikhroli Jetty", 108: "Retibunder",
    // ── Bandra / Khar / Santacruz / Juhu ──
    74: "Santacruz", 76: "Juhu", 77: "BKC", 92: "Khar Danda", 93: "Bandra",
    94: "Khar", 95: "Pali Hill", 96: "Dharavi", 97: "Kalina",
    // ── Kurla / Chembur / east ──
    101: "Kohinoor", 109: "Matunga", 110: "Sion", 111: "Dadar", 112: "King Circle",
    113: "Tilak Nagar", 114: "Chembur", 125: "LBS Marg", 126: "Govandi",
    130: "Chunabhatti", 131: "Deonar", 132: "Mankhurd", 140: "Kurla",
    // ── Mahim / Worli / Parel ──
    120: "Worli Sea Face", 121: "Worli", 122: "Mahim", 123: "Siddhivinayak",
    124: "Shivaji Park", 137: "Mahalaxmi", 138: "Lower Parel", 139: "Parel",
    149: "Mumbai Central", 150: "Currey Road", 151: "Lalbaug", 152: "Chinchpokli",
    154: "Wadala", 155: "Sewri", 156: "Hay Bunder", 157: "Ferry Wharf",
    // ── South Mumbai ──
    144: "Malabar Hill", 145: "Haji Ali", 146: "Breach Candy", 147: "Kemps Corner",
    148: "Tardeo", 153: "CSMT", 163: "Churchgate", 164: "Opera House",
    165: "Bhuleshwar", 166: "Byculla", 167: "Cotton Green", 168: "Dockyard Road",
    176: "Marine Drive", 177: "Girgaon Chowpatty", 178: "Kalbadevi", 179: "Zaveri Bazaar",
    180: "Crawford Market", 181: "Bhendi Bazaar", 182: "Sandhurst Road", 183: "Reay Road",
    189: "Cuffe Parade", 190: "Nariman Point", 191: "Fort", 192: "Colaba",
    193: "Masjid Bunder", 194: "Gateway of India", 196: "Mazgaon",
    // ── Across the creek: Navi Mumbai / Panvel / Uran ──
    116: "Airoli", 117: "Rabale", 118: "Ghansoli", 119: "Mahape", 127: "Talavali",
    128: "Vashi", 129: "Kopar Khairane", 133: "Juhu Gaon", 134: "Turbhe",
    135: "Turbhe Naka", 136: "Taloja", 141: "Palm Beach", 142: "Sanpada",
    143: "Juinagar", 158: "Nerul", 159: "Seawoods", 160: "Belapur", 161: "Kharghar",
    162: "Taloja Phata", 169: "Nhava", 170: "Sheva", 171: "Roadpali", 172: "Sarsole",
    173: "Kalamboli", 174: "Panvel", 175: "New Panvel", 184: "JNPT", 185: "Uran",
    186: "Dronagiri", 187: "Ulwe", 188: "Kamothe", 195: "Elephanta", 197: "Mora",
    198: "Karanja", 199: "Khandeshwar",
  },
};

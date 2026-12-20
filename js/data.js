// DOT. Magazine · Issue 01
// Structure and names for the scripts. The readable copy also lives in index.html, so the page works with scripts off.
// Three names (Verdant, Keystone, Almanac) are proposals and not yet confirmed by the owner.

export const TONES = {
  paper: "#F6F1E7", ink: "#141312", orange: "#E8490F",
  indigo: "#1D2F55", terra: "#C4572B", cobalt: "#1F48B8",
};

// Three floors, bottom to top. `tone` is the ink of that floor (halftone, masthead, chapter card, rail).
export const FLOORS = [
  { i: 0, key: "f0", label: "Ground floor", title: "The place", tone: "indigo", datum: "+0.00", range: "Rooms 01 to 05" },
  { i: 1, key: "f1", label: "First floor",  title: "The hand",  tone: "terra",  datum: "+4.20", range: "Rooms 06 to 10" },
  { i: 2, key: "f2", label: "Second floor", title: "The idea",  tone: "cobalt", datum: "+8.40", range: "Rooms 11 to 15" },
];
export const ROOF = { datum: "+12.60" };

// Fifteen rooms in walking order. `col` is the bay from the left (0 to 4): the route is a serpentine,
// left to right on the ground floor, right to left on the first, left to right on the second.
export const ROOMS = [
  { n: 1,  id: "portrait",      name: "Portrait",           floor: 0, col: 0, line: "One studio and the projects that define it. Architects and studios, built or unbuilt." },
  { n: 2,  id: "atmosphere",    name: "Atmosphere",         floor: 0, col: 1, line: "Interiors, light and how a space feels to be in. Show us a room you designed." },
  { n: 3,  id: "terrain",       name: "Terrain",            floor: 0, col: 2, line: "Where does the building end and the ground begin? Landscape and ecology, from architects and students." },
  { n: 4,  id: "common-ground", name: "Common Ground",      floor: 0, col: 3, line: "Public spaces and the lives they bring together. Designed for many people? It belongs here." },
  { n: 5,  id: "patina",        name: "Patina",             floor: 0, col: 4, line: "Heritage, memory and the care of existing buildings. For work on a building that was already there." },
  { n: 6,  id: "atelier",       name: "Atelier",            floor: 1, col: 4, line: "Art, sculpture and the work of the maker. Artists: an artwork counts as a project." },
  { n: 7,  id: "matter",        name: "Matter",             floor: 1, col: 3, line: "Materials, and what they make possible. Architects show the work. Brands join through the brand places." },
  { n: 8,  id: "palette",       name: "Palette",            floor: 1, col: 2, line: "Materials, colours and textures, composed by architects into moodboards." },
  { n: 9,  id: "verdant",       name: "Verdant",            floor: 1, col: 1, line: "Eco-friendly products and the brands that make them. Used one in a project? Show us." },
  { n: 10, id: "tectonics",     name: "Tectonics",          floor: 1, col: 0, line: "The intelligence of building is in the joint. Details and assemblies, drawn or built." },
  { n: 11, id: "interface",     name: "Interface",          floor: 2, col: 0, line: "AI and the changing tools of design. For anyone designing with a new tool." },
  { n: 12, id: "school",        name: "School of Thought", floor: 2, col: 1, line: "Teaching voices, student work and emerging ideas. Student projects count." },
  { n: 13, id: "keystone",      name: "Keystone",           floor: 2, col: 2, line: "Inside DezignBank, the network behind DOT. Where design files, moodboards and products meet." },
  { n: 14, id: "almanac",       name: "Almanac",            floor: 2, col: 3, line: "The quarter ahead, on one page. What is open, what is being selected and what comes out next." },
  { n: 15, id: "horizon",       name: "Horizon",            floor: 2, col: 4, line: "Competitions and gatherings for the design calendar. Running one? Tell the DOT. team." },
];

// Giant masthead behind each model. Long names break into two lines.
export const MASTHEAD = {
  "common-ground": ["Common", "Ground"],
  "school": ["School of", "Thought"],
};

// The relay on the cover picture: where each of the five figures stands (fractions of the tower image).
export const HANDS = [
  { word: "Learn",  at: [0.19, 0.86] },
  { word: "Draw",   at: [0.165, 0.55] },
  { word: "Make",   at: [0.40, 0.45] },
  { word: "Finish", at: [0.22, 0.665] },
  { word: "Live",   at: [0.37, 0.225] },
];

// Chapter cards shown on the flood of the dot.
export const CHAPTERS = {
  enter: { tone: "orange", on: "ink" },
  f0: { tone: "indigo", on: "paper", floor: 0 },
  f1: { tone: "terra", on: "paper", floor: 1 },
  f2: { tone: "cobalt", on: "paper", floor: 2 },
};

// Named stops, in scroll order. Keys, film mode, the rail and ?at= all use these names.
export const STOPS = [
  "cover", "hand1", "hand2", "hand3", "hand4", "hand5", "relay-end",
  "enter", "f0", "r01", "r02", "r03", "r04", "r05",
  "f1", "r06", "r07", "r08", "r09", "r10",
  "f2", "r11", "r12", "r13", "r14", "r15",
  "poster", "street", "join",
];

export const CONTACT = {
  whatsapp: [
    { label: "+91 87966 89847", href: "https://wa.me/918796689847" },
    { label: "+91 98105 97776", href: "https://wa.me/919810597776" },
  ],
  email: "dot.Magazine@dezignbank.com",
  drafts: {
    featured: "Hello DOT. Magazine, I would like to tell you about a project for Issue 01.\nName: \nCity: \nAbout the work: ",
    join: "Hello DOT. Magazine, we would like to request to join Issue 01.",
  },
};

export const pad = (n) => String(n).padStart(2, "0");
export const roomStop = (n) => "r" + pad(n);
export const floorOf = (n) => FLOORS[ROOMS[n - 1].floor];

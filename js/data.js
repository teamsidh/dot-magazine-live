
export const TONES = {
  paper: "#F6F1E7", ink: "#141312", orange: "#E8490F",
  indigo: "#1D2F55", terra: "#C4572B", cobalt: "#1F48B8",
};
export const FLOORS = [
  { i: 0, key: "f0", label: "Ground floor", title: "The place", tone: "indigo", datum: "+0.00", range: "Rooms 01 to 05", question: "What does a building owe its street?" },
  { i: 1, key: "f1", label: "First floor",  title: "The hand",  tone: "terra",  datum: "+4.20", range: "Rooms 06 to 10", question: "What does a material know that a drawing does not?" },
  { i: 2, key: "f2", label: "Second floor", title: "The idea",  tone: "cobalt", datum: "+8.40", range: "Rooms 11 to 15", question: "If a tool can draw anything, what is still worth drawing by hand?" },
];
export const QUESTION_LABEL = "Sample question";
export const ROOF = { datum: "+12.60" };
export const ROOMS = [
  { n: 1,  id: "portrait",      name: "Portrait",           floor: 0, col: 0, line: "One studio and the projects that define it. Architects and studios, built or unbuilt.", actLine: "One studio at a time.", cta: "Tell us about your studio" },
  { n: 2,  id: "atmosphere",    name: "Atmosphere",         floor: 0, col: 1, line: "Interiors, light and how a space feels to be in. Tell us about a room you designed.", actLine: "Light is a material too.", cta: "Tell us about your interior" },
  { n: 3,  id: "terrain",       name: "Terrain",            floor: 0, col: 2, line: "Where does the building end and the ground begin? Landscape and ecology, from architects and students.", actLine: "The ground was here first.", cta: "Tell us about your landscape" },
  { n: 4,  id: "common-ground", name: "Common Ground",      floor: 0, col: 3, line: "Public spaces and the lives they bring together. Designed for many people? It belongs here.", actLine: "A square is finished by the people in it.", cta: "Tell us about your public space" },
  { n: 5,  id: "patina",        name: "Patina",             floor: 0, col: 4, line: "Heritage, memory and the care of existing buildings. For work on a building that was already there.", actLine: "Repair, do not replace.", cta: "Tell us about your heritage project" },
  { n: 6,  id: "atelier",       name: "Atelier",            floor: 1, col: 4, line: "Art, sculpture and the work of the maker. Artists: an artwork counts as a project.", actLine: "The hand leaves its mark.", cta: "Tell us about your art" },
  { n: 7,  id: "matter",        name: "Matter",             floor: 1, col: 3, line: "Materials, and what they make possible. Told through the buildings that use them.", actLine: "Every material has a grain.", cta: "Architects: tell us what you built" },
  { n: 8,  id: "palette",       name: "Palette",            floor: 1, col: 2, line: "Moodboards of materials, colours and textures. Architects compose them.", actLine: "A palette is a set of decisions.", cta: "Architects: tell us about your palette" },
  { n: 9,  id: "verdant",       name: "Verdant",            floor: 1, col: 1, line: "Eco-friendly products, seen in the projects that use them. Used one? Tell us.", actLine: "Green is how it is built, not how it looks.", cta: "Architects: tell us about your project" },
  { n: 10, id: "tectonics",     name: "Tectonics",          floor: 1, col: 0, line: "The intelligence of building is in the joint. Details and assemblies, drawn or built.", actLine: "The joint tells the truth.", cta: "Tell us about your detail" },
  { n: 11, id: "interface",     name: "Interface",          floor: 2, col: 0, line: "AI and the changing tools of design. For anyone designing with a new tool.", actLine: "New tools, the same questions.", cta: "Designing with new tools? Tell us about your work" },
  { n: 12, id: "school",        name: "School of Thought", floor: 2, col: 1, line: "Teaching voices, student work and emerging ideas. Student projects count.", actLine: "Every studio starts as a classroom.", cta: "Students and teachers: tell us about your work" },
  { n: 13, id: "keystone",      name: "Keystone",           floor: 2, col: 2, line: "From DezignBank, the network behind DOT.: where to find design files, the materials behind an image, and product specifications.", actLine: "One stone holds the arch.", cta: "Visit DezignBank" },
  { n: 14, id: "almanac",       name: "Almanac",            floor: 2, col: 3, line: "The quarter ahead, on one page. What is open, what is being selected and what comes out next.", actLine: "The sun keeps the time.", cta: "Take part in Issue 01" },
  { n: 15, id: "horizon",       name: "Horizon",            floor: 2, col: 4, line: "Competitions and gatherings for the design calendar. Running one? Tell the DOT. team.", actLine: "Look up. What comes next?", cta: "Running a competition or a gathering? Tell us" },
];
export const MASTHEAD = {
  "common-ground": ["Common", "Ground"],
  "school": ["School of", "Thought"],
};
export const HANDS = [
  { word: "Learn",  at: [0.19, 0.86] },
  { word: "Draw",   at: [0.165, 0.55] },
  { word: "Make",   at: [0.40, 0.45] },
  { word: "Finish", at: [0.22, 0.665] },
  { word: "Live",   at: [0.37, 0.225] },
];
export const CHAPTERS = {
  enter: { tone: "orange", on: "ink" },
  f0: { tone: "indigo", on: "paper", floor: 0 },
  f1: { tone: "terra", on: "paper", floor: 1 },
  f2: { tone: "cobalt", on: "paper", floor: 2 },
};
export const STOPS = [
  "cover", "hand1", "hand2", "hand3", "hand4", "hand5", "relay-end",
  "enter", "f0", "r01", "r02", "r03", "r04", "r05",
  "f1", "r06", "r07", "r08", "r09", "r10",
  "f2", "r11", "r12", "r13", "r14", "r15",
  "poster", "street", "sample", "join",
];
export const CONTACT = {
  whatsapp: [
    { label: "+91 87966 89847", href: "https://wa.me/918796689847" },
    { label: "+91 98105 97776", href: "https://wa.me/919810597776" },
  ],
  email: "dot.magazine@dezignbank.com",
  routes: { whatsapp: ["for work, brands and readers", "second number"], email: "for all three" },
  drafts: {
    featured: "Hello DOT. Magazine, I would like to tell you about a project for Issue 01.",
    join: "Hello DOT. Magazine, we would like to request to join Issue 01.",
    copy: "Hello DOT. Magazine, please send me the free digital copy of Issue 01.",
    print: "If our studio is eligible, please post us a printed copy too.",
  },
};
export const pad = (n) => String(n).padStart(2, "0");
export const roomStop = (n) => "r" + pad(n);
export const floorOf = (n) => FLOORS[ROOMS[n - 1].floor];

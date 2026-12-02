export interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Recipe {
  id: number;
  name: string;
  box: CropBox;
  color: string;
  bitIndex: number;
  ingredients: string;
  barcodeDigits: string;
}

export interface HeroBitSpec {
  x: number;
  y: number;
  size: number;
  rot: number;
  bit: number;
}

export interface ArcSlotSpec {
  dx: number;
  dy: number;
  h: number;
  rz: number;
  ry: number;
}

export const SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145413_b1274d7e-45d1-4518-8e49-1b8a462c65e3.png&w=2200&q=85';

export const INTRO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261130_143639_716cfa91-d23b-466b-abc0-358ce9355913.mp4';

export const SHEET_W = 2688;
export const SHEET_H = 1520;
export const PACK_PAD = 4;
export const BIT_PAD = 0;

export const BH = (754 + 8) / (486 + 8);
export const HS = 0.84;

export const SHAPE = {
  prof: 'bag' as const,
  crTop: 0.07,
  crBot: 0,
  puff: 0.1,
};

export const START_INDEX = 1;

export const RECIPES: Recipe[] = [
  {
    id: 0,
    name: 'Salmon & Sweet Potato',
    box: { x: 55, y: 206, w: 486, h: 754 },
    color: '#f2a98a',
    bitIndex: 0,
    ingredients: 'Salmon, sweet potato, chickpea flour, egg, flaxseed.',
    barcodeDigits: '5 060912 440108',
  },
  {
    id: 1,
    name: 'Blueberry Oat',
    box: { x: 579, y: 208, w: 486, h: 754 },
    color: '#a7b4e3',
    bitIndex: 1,
    ingredients: 'Blueberries, gluten-free oats, chickpea flour, egg, coconut oil.',
    barcodeDigits: '5 060912 440214',
  },
  {
    id: 2,
    name: 'Peanut Butter Banana',
    box: { x: 1104, y: 208, w: 486, h: 754 },
    color: '#e9c98a',
    bitIndex: 2,
    ingredients: 'Peanut butter, banana, chickpea flour, egg, honey.',
    barcodeDigits: '5 060912 440320',
  },
  {
    id: 3,
    name: 'Pumpkin Spice',
    box: { x: 1623, y: 209, w: 486, h: 754 },
    color: '#ee9e5c',
    bitIndex: 3,
    ingredients: 'Pumpkin, chickpea flour, egg, cinnamon, coconut oil.',
    barcodeDigits: '5 060912 440436',
  },
  {
    id: 4,
    name: 'Beef & Beet',
    box: { x: 2144, y: 210, w: 486, h: 754 },
    color: '#c98d9c',
    bitIndex: 4,
    ingredients: 'Beef, beetroot, chickpea flour, egg, parsley.',
    barcodeDigits: '5 060912 440542',
  },
];

export const BITS: CropBox[] = [
  { x: 80, y: 1056, w: 402, h: 327 },
  { x: 603, y: 1081, w: 426, h: 308 },
  { x: 1138, y: 1061, w: 394, h: 325 },
  { x: 1661, y: 1063, w: 403, h: 323 },
  { x: 2176, y: 1061, w: 394, h: 337 },
];

export const HERO_BITS: HeroBitSpec[] = [
  { x: 0.12, y: 0.2, size: 120, rot: -18, bit: 0 },
  { x: 0.86, y: 0.18, size: 96, rot: 22, bit: 2 },
  { x: 0.07, y: 0.74, size: 84, rot: 12, bit: 3 },
  { x: 0.655, y: 0.15, size: 78, rot: -10, bit: 4 },
  { x: 0.205, y: 0.885, size: 70, rot: 30, bit: 1 },
];

export const ARC_SLOTS: ArcSlotSpec[] = [
  { dx: 0, dy: 0, h: 430, rz: 0, ry: 0 },
  { dx: 245, dy: 24, h: 330, rz: 4, ry: 16 },
  { dx: 452, dy: 44, h: 312, rz: 8, ry: 26 },
  { dx: 660, dy: 80, h: 296, rz: 12, ry: 34 },
  { dx: 860, dy: 118, h: 280, rz: 15, ry: 40 },
];

export const ANALYSIS_ROWS = [
  { label: 'Protein', value: '24%', bold: true },
  { label: 'Fat', value: '9%', bold: true },
  { label: 'Fibre', value: '4%', bold: false },
  { label: 'Moisture', value: '12%', bold: false },
  { label: 'Ash', value: '6%', bold: false },
  { label: 'Treats / day', value: '3–5', bold: false },
  { label: 'Grain', value: 'none', bold: false },
];

export interface InsideStepDef {
  num: string;
  headlineLines?: string[];
  captionLines: string[];
  angle: number;
  ariaLabel: string;
}

export const INSIDE_STEPS: InsideStepDef[] = [
  {
    num: '01',
    headlineLines: ['REAL FOOD,', 'FIRST'],
    captionLines: ['Fish, fruit, veg.', "Nothing you can't say."],
    angle: 0,
    ariaLabel: 'Step 1: real food',
  },
  {
    num: '02',
    headlineLines: ['BAKED SLOW,', 'WAGGED FAST'],
    captionLines: ['Real food.', 'No fillers.'],
    angle: 180,
    ariaLabel: 'Step 2: baked slow',
  },
  {
    num: '03',
    headlineLines: ['PACKED', 'SAME DAY'],
    captionLines: ['Baked at dawn.', 'Sealed by noon.'],
    angle: 360,
    ariaLabel: 'Step 3: packed same day',
  },
  {
    num: '04',
    captionLines: ['Grain free.', 'Vet approved recipes.'],
    angle: 720,
    ariaLabel: 'Step 4: your recipe',
  },
];

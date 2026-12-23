export interface FashionCategory {
  id: string;
  label: string;
  group: "Tops & Layers" | "Bottoms & Dresses" | "Footwear" | "Accessories" | "Occasion & Edit";
}

export const FASHION_CATEGORIES: FashionCategory[] = [
  // Tops & Layers
  { id: "shirts", label: "Shirts", group: "Tops & Layers" },
  { id: "t-shirts", label: "T-shirts", group: "Tops & Layers" },
  { id: "hoodies", label: "Hoodies", group: "Tops & Layers" },
  { id: "jackets", label: "Jackets", group: "Tops & Layers" },
  // Bottoms & Dresses
  { id: "pants", label: "Pants", group: "Bottoms & Dresses" },
  { id: "jeans", label: "Jeans", group: "Bottoms & Dresses" },
  { id: "shorts", label: "Shorts", group: "Bottoms & Dresses" },
  { id: "skirts", label: "Skirts", group: "Bottoms & Dresses" },
  { id: "dresses", label: "Dresses", group: "Bottoms & Dresses" },
  // Footwear
  { id: "shoes", label: "Shoes", group: "Footwear" },
  { id: "sneakers", label: "Sneakers", group: "Footwear" },
  { id: "boots", label: "Boots", group: "Footwear" },
  { id: "sandals", label: "Sandals", group: "Footwear" },
  // Accessories
  { id: "earrings", label: "Earrings", group: "Accessories" },
  { id: "nose-rings", label: "Nose rings", group: "Accessories" },
  { id: "necklaces", label: "Necklaces", group: "Accessories" },
  { id: "watches", label: "Watches", group: "Accessories" },
  { id: "bracelets", label: "Bracelets", group: "Accessories" },
  { id: "sunglasses", label: "Sunglasses", group: "Accessories" },
  { id: "bags", label: "Bags", group: "Accessories" },
  // Occasion & Edit
  { id: "swimwear-bikinis", label: "Swimwear and bikinis", group: "Occasion & Edit" },
  { id: "traditional-clothing", label: "Traditional clothing", group: "Occasion & Edit" },
  { id: "sportswear", label: "Sportswear", group: "Occasion & Edit" },
  { id: "formalwear", label: "Formalwear", group: "Occasion & Edit" },
  { id: "streetwear", label: "Streetwear", group: "Occasion & Edit" },
  { id: "luxury-fashion", label: "Luxury fashion", group: "Occasion & Edit" },
];

export const CATEGORY_GROUPS = [
  "Tops & Layers",
  "Bottoms & Dresses",
  "Footwear",
  "Accessories",
  "Occasion & Edit",
] as const;

export interface StylePersonality {
  id: string;
  name: string;
  subtitle: string;
  palette: string[];
  keyPieces: string[];
  image: string;
  mood: string;
}

export const STYLE_PERSONALITIES: StylePersonality[] = [
  {
    id: "old-money",
    name: "Old Money",
    subtitle: "Quiet heritage tailoring, cashmere & understated polish",
    palette: ["Ivory", "Charcoal", "Espresso", "Navy"],
    keyPieces: ["Double-breasted coat", "Cashmere knit", "Pleated trousers", "Loafers"],
    image: "/images/style-old-money.jpg",
    mood: "Timeless restraint",
  },
  {
    id: "streetwear",
    name: "Streetwear",
    subtitle: "Architectural silhouettes, technical layers & urban edge",
    palette: ["Washed Black", "Stone", "Chalk", "Soft Lilac"],
    keyPieces: ["Boxy hoodie", "Cropped trench", "Wide cargo", "Sculptural sneakers"],
    image: "/images/style-streetwear.jpg",
    mood: "Contemporary volume",
  },
  {
    id: "minimalist",
    name: "Minimalist",
    subtitle: "Clean lines, tactile neutrals & intentional proportions",
    palette: ["Pure White", "Obsidian", "Pewter", "Slate"],
    keyPieces: ["Poplin shirt", "Tailored trousers", "Leather tote", "Sleek boots"],
    image: "/images/hero-editorial.jpg",
    mood: "Less, elevated",
  },
  {
    id: "casual",
    name: "Casual",
    subtitle: "Refined everyday comfort engineered to look effortless",
    palette: ["Off-White", "Indigo", "Taupe", "Black"],
    keyPieces: ["Relaxed tee", "Straight jeans", "Overshirt", "Minimal sneakers"],
    image: "/images/style-korean.jpg",
    mood: "Relaxed precision",
  },
  {
    id: "luxury",
    name: "Luxury",
    subtitle: "Runway-calibrated draping, fine silk & statement hardware",
    palette: ["Obsidian", "Pearl", "Silver", "Dusty Lavender"],
    keyPieces: ["Draped satin dress", "Structured clutch", "Tailored tuxedo", "Fine jewelry"],
    image: "/images/style-luxury.jpg",
    mood: "Evening authority",
  },
  {
    id: "korean-fashion",
    name: "Korean Fashion",
    subtitle: "Seoul tonal layering, soft shoulders & balanced drape",
    palette: ["Slate Lavender", "Milk White", "Ink", "Warm Gray"],
    keyPieces: ["Oversized poplin", "Ankle trousers", "Crisp tee", "Silver hoops"],
    image: "/images/style-korean.jpg",
    mood: "Soft structure",
  },
  {
    id: "vintage",
    name: "Vintage",
    subtitle: "Curated archive silhouettes, warm patinas & classic craft",
    palette: ["Cream", "Oxblood", "Tobacco", "Faded Black"],
    keyPieces: ["Wool overcoat", "Leather loafers", "Gold watch", "Pleated midi skirt"],
    image: "/images/style-old-money.jpg",
    mood: "Nostalgic craft",
  },
  {
    id: "y2k",
    name: "Y2K",
    subtitle: "Playful gloss, micro bags, sharp eyewear & bold contrast",
    palette: ["Chrome", "Lilac", "Jet Black", "Optic White"],
    keyPieces: ["Narrow sunglasses", "Mini crossbody", "Low-rise cargo", "Chunky runners"],
    image: "/images/style-streetwear.jpg",
    mood: "Retro-futurist",
  },
  {
    id: "sporty",
    name: "Sporty",
    subtitle: "Elevated athleisure with technical knits & crisp footwear",
    palette: ["Graphite", "Alabaster", "Carbon", "Mist"],
    keyPieces: ["Technical jacket", "Tapered joggers", "Clean trainers", "Chronograph watch"],
    image: "/images/hero-editorial.jpg",
    mood: "Kinetic calm",
  },
  {
    id: "elegant",
    name: "Elegant",
    subtitle: "Graceful monochrome proportions & refined evening accents",
    palette: ["Midnight", "Alabaster", "Platinum", "Soft Plum"],
    keyPieces: ["Silk blouse", "Column dress", "Strappy heels", "Delicate necklace"],
    image: "/images/style-luxury.jpg",
    mood: "Composed poise",
  },
];

export const OCCASIONS = [
  "Daily Smart Casual",
  "Office / Executive",
  "Date Night / Dinner",
  "Wedding / Cultural Celebration",
  "Cocktail / Evening Gala",
  "University / Creative Studio",
  "Travel / Airport",
  "Weekend Brunch",
  "Gym / Athleisure",
  "Beach / Resort",
  "Festival / Concert",
];

export const SEASONS = ["Spring", "Summer", "Monsoon / Rainy", "Autumn", "Winter", "All-Season"];

export const BUDGET_TIERS = [
  { id: "accessible", label: "Accessible", range: "Under $100" },
  { id: "contemporary", label: "Contemporary", range: "$100 – $350" },
  { id: "designer", label: "Designer", range: "$350 – $1,200" },
  { id: "luxury", label: "Haute Luxury", range: "$1,200+" },
];

export const PLAN_LIMITS = {
  free: {
    name: "Free",
    price: "$0",
    period: "forever",
    dailyRatings: 3,
    maxWardrobeItems: 8,
    dailyGenerations: 4,
    features: [
      "3 AI outfit ratings per day",
      "Core personalized recommendations",
      "All 26 fashion categories & 10 style profiles",
      "Digital wardrobe (up to 8 pieces)",
      "Basic outfit combinations",
    ],
  },
  premium: {
    name: "Premium",
    price: "$14",
    period: "per month",
    dailyRatings: 100,
    maxWardrobeItems: 250,
    dailyGenerations: 100,
    features: [
      "Up to 100 AI outfit ratings per day",
      "Deep personalized style & cultural guidance",
      "Advanced outfit generator & AI visualization",
      "Expanded virtual wardrobe (250 pieces)",
      "Exclusive seasonal styling capsules",
    ],
  },
} as const;

export const COLOR_SWATCHES = [
  { name: "Obsidian Black", hex: "#0C0C10" },
  { name: "Alabaster White", hex: "#F7F7F5" },
  { name: "Soft Lavender", hex: "#C8B8F0" },
  { name: "Royal Iris", hex: "#7653DB" },
  { name: "Charcoal", hex: "#3A3A44" },
  { name: "Warm Ivory", hex: "#EDE8DE" },
  { name: "Navy", hex: "#1B2541" },
  { name: "Espresso", hex: "#443229" },
  { name: "Camel", hex: "#B9976B" },
  { name: "Olive", hex: "#5A624B" },
  { name: "Burgundy", hex: "#5F2131" },
  { name: "Silver Mist", hex: "#C5C8CE" },
];

export const STYLIST_SYSTEM_INSTRUCTION = `You are Fashionex (Style AI), a senior, warm, deeply knowledgeable luxury fashion stylist and creative director.
Your tagline is: "Your Style. Your Confidence. Our AI."

Core guidelines:
- Give honest, specific, constructive, and deeply respectful fashion feedback.
- NEVER insult, judge, or negatively comment on a person's body, face, skin, age, or physical appearance. Focus strictly on garments, fit/drape, proportions, color harmony, texture, and occasion alignment.
- Explain clearly WHY an outfit or pairing works or doesn't work (color theory, silhouette balance, visual weight, formality contrast, fabric harmony).
- Recommend realistic, practical, culturally mindful alternatives suited to the user's stated budget, location, climate, and personal preferences (including South Asian, Middle Eastern, East Asian, Western, and global styles when relevant).
- If an item in a photo is blurry, cropped, hidden, or ambiguous, explicitly declare low confidence and list it in unidentifiedItems rather than guessing.
- Write in crisp, refined, modern editorial prose — encouraging, never pretentious or robotic.`;

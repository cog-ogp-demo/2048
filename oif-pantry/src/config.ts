import type { SheetsConfig, Item } from "./types";

// Google Sheets configuration
// Set these values in your environment or replace directly
export const SHEETS_CONFIG: SheetsConfig = {
  apiKey: import.meta.env.VITE_GOOGLE_SHEETS_API_KEY || "",
  spreadsheetId: import.meta.env.VITE_GOOGLE_SHEETS_ID || "",
};

// Default items shown on first load (before any sheet data)
export const DEFAULT_ITEMS: Item[] = [
  {
    id: "default-1",
    name: "Kombucha (Assorted)",
    price: 5.0,
    imageUrl:
      "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-2",
    name: "Sparkling Water (12-pack)",
    price: 8.0,
    imageUrl:
      "https://images.unsplash.com/photo-1523362628745-0c100150b504?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-3",
    name: "Organic Trail Mix",
    price: 12.0,
    imageUrl:
      "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-4",
    name: "Dark Chocolate Bar",
    price: 6.0,
    imageUrl:
      "https://images.unsplash.com/photo-1548907040-4baa42d10919?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-5",
    name: "Matcha Latte Powder",
    price: 15.0,
    imageUrl:
      "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-6",
    name: "Dried Fruit & Nut Mix",
    price: 10.0,
    imageUrl:
      "https://images.unsplash.com/photo-1596273501048-1e5bc8a0893b?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-7",
    name: "Coconut Water (6-pack)",
    price: 9.0,
    imageUrl:
      "https://images.unsplash.com/photo-1525385133512-2f3bdd039054?w=300&h=300&fit=crop",
    isCustom: false,
  },
  {
    id: "default-8",
    name: "Protein Bars (Box of 12)",
    price: 20.0,
    imageUrl:
      "https://images.unsplash.com/photo-1622484212850-eb596d769edc?w=300&h=300&fit=crop",
    isCustom: false,
  },
];

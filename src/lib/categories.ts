export const FIXED_CATEGORIES = [
  "Production",
  "Main Meals",
  "Drinks",
  "Pastry & Dessert",
  "Sauces and Bases",
] as const;

export type FixedCategory = (typeof FIXED_CATEGORIES)[number];
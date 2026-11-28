export interface BaseIngredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface SecondaryIngredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  note?: string;
}

export interface ProcessStep {
  step: string;
  time?: string;
}

export type RecipeCategory = string;

export interface CategoryRecord {
  id: string;
  name: string;
}

export interface Recipe {
  id: string;
  title: string;
  category: RecipeCategory;
  prepTime?: string;
  serviceTime?: string;
  baseYieldNote?: string;
  baseIngredient: BaseIngredient;
  ingredients: SecondaryIngredient[];
  preppingProcess: ProcessStep[];
  servingProcedure: ProcessStep[];
  updatedAt: string;
}

export type RecipePayload = Omit<Recipe, "id" | "updatedAt">;
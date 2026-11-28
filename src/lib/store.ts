import { getSql } from './db';
import { Recipe, RecipePayload } from './types';

export const DEFAULT_SAMPLE_RECIPES: Recipe[] = [
  {
    id: 'rec_sourdough_01',
    title: 'Artisan Sourdough Country Loaf',
    category: 'Baking',
    prepTime: '35 mins active + 4h bulk ferment',
    serviceTime: '42 mins bake @ 245°C',
    baseYieldNote: '2 Boule Loaves (~925g each)',
    baseIngredient: { name: 'Unbleached Bread Flour', quantity: 1000, unit: 'g' },
    ingredients: [
      { id: 'ing_101', name: 'Filtered Water (Warm 26°C)', quantity: 750, unit: 'g', note: '75% hydration' },
      { id: 'ing_102', name: 'Active Sourdough Levain', quantity: 200, unit: 'g', note: '100% hydration, peaked' },
      { id: 'ing_103', name: 'Fine Sea Salt', quantity: 20, unit: 'g', note: '2% baker’s percentage' },
      { id: 'ing_104', name: 'Stone-Ground Whole Wheat Flour', quantity: 100, unit: 'g', note: '10% flavor complexity' },
    ],
    preppingProcess: [
      { step: 'Disperse Active Sourdough Levain into warm filtered water (26°C) using a dough whisk until milky.', time: '3 mins' },
      { step: 'Add Unbleached Bread Flour and Whole Wheat Flour; mix by hand until no dry spots remain. Cover and autolyse.', time: '45 mins' },
      { step: 'Sprinkle Fine Sea Salt over dough with a splash of reserved water and pinch/fold thoroughly for 4 minutes.', time: '5 mins' },
      { step: 'Perform 4 sets of gentle coil folds spaced 30 minutes apart during bulk fermentation at 24°C until risen 60%.', time: '3.5 hrs' },
      { step: 'Turn onto lightly floured bench, divide evenly, pre-shape into rounds, rest 20 mins, then shape into tight batards/boules and cold-proof in bannetons at 4°C.', time: '12–16 hrs' },
    ],
    servingProcedure: [
      { step: 'Preheat cast-iron Dutch oven inside oven at 245°C (475°F) for at least 35 minutes prior to baking.', time: '35 mins' },
      { step: 'Invert cold dough onto parchment paper, dust lightly with rice flour, and score a 1.5 cm deep ear at a 30° angle.', time: '2 mins' },
      { step: 'Bake covered with steam for 20 minutes, then remove lid, reduce oven to 225°C, and bake until deep mahogany crust forms (internal temp 98°C).', time: '22 mins' },
      { step: 'Transfer to wire cooling rack for at least 60 minutes before slicing so crumb structure sets cleanly; serve with cultured salted butter.', time: '60 mins' },
    ],
    updatedAt: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'rec_chicken_02',
    title: 'Herb-Crusted Chicken Breast with Pan Jus',
    category: 'Mains',
    prepTime: '20 mins mise en place',
    serviceTime: '14 mins sear & baste',
    baseYieldNote: '4 Entrée Portions',
    baseIngredient: { name: 'Skin-On Chicken Breast', quantity: 800, unit: 'g' },
    ingredients: [
      { id: 'ing_201', name: 'Extra Virgin Olive Oil', quantity: 30, unit: 'ml', note: 'High-heat searing' },
      { id: 'ing_202', name: 'Unsalted Cultured Butter', quantity: 45, unit: 'g', note: 'Cubed cold for basting & jus' },
      { id: 'ing_203', name: 'Fresh Garlic Cloves', quantity: 4, unit: 'pcs', note: 'Crushed with skin on' },
      { id: 'ing_204', name: 'Kosher Salt', quantity: 10, unit: 'g', note: '1.25% dry-brine seasoning' },
      { id: 'ing_205', name: 'Fresh Thyme, Rosemary & Chives', quantity: 16, unit: 'g', note: 'Sprigs for basting + finely minced herb crust' },
      { id: 'ing_206', name: 'Roasted Chicken Stock', quantity: 160, unit: 'ml', note: 'Reduced for pan jus' },
      { id: 'ing_207', name: 'Fresh Lemon Juice', quantity: 15, unit: 'ml', note: 'Brightens finished jus' },
    ],
    preppingProcess: [
      { step: 'Trim excess fat from Skin-On Chicken Breasts, pat completely dry with paper towels, and score skin lightly.', time: '5 mins' },
      { step: 'Season evenly on all sides with Kosher Salt and freshly cracked black pepper; let temper on wire rack for 15 minutes.', time: '15 mins' },
      { step: 'Strip half the thyme and chives and finely mince for the finishing herb crust; keep remaining sprigs whole with crushed garlic cloves.', time: '5 mins' },
      { step: 'Measure Roasted Chicken Stock and Fresh Lemon Juice into station mise en place cups next to the range.', time: '2 mins' },
    ],
    servingProcedure: [
      { step: 'Heat Extra Virgin Olive Oil in a heavy stainless-steel skillet over medium-high heat; place chicken skin-side down and press gently for 10 seconds.', time: '6 mins' },
      { step: 'Once skin is crisp and golden brown, flip breasts, lower heat to medium, and add 30g Unsalted Butter, whole herb sprigs, and crushed garlic.', time: '4 mins' },
      { step: 'Continuously baste foaming herb butter over chicken until internal core reaches 72°C (162°F); transfer to warm rack to rest 5 minutes (carryover to 74°C).', time: '5 mins' },
      { step: 'Pour off excess fat, deglaze skillet with Roasted Chicken Stock, reduce by half, and mount with remaining 15g cold butter and Fresh Lemon Juice.', time: '3 mins' },
      { step: 'Roll rested chicken skin-side in minced fresh herbs, slice on a bias into 3 medallions per portion, and ladle warm pan jus around plate.', time: '2 mins' },
    ],
    updatedAt: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'rec_pastrycream_03',
    title: 'Classic Vanilla Bean Pastry Cream',
    category: 'Pastry & Dessert',
    prepTime: '15 mins',
    serviceTime: '10 mins cook + 2h chill',
    baseYieldNote: '680g Crème Pâtissière',
    baseIngredient: { name: 'Whole Milk (3.5% Fat)', quantity: 500, unit: 'ml' },
    ingredients: [
      { id: 'ing_301', name: 'Large Egg Yolks', quantity: 100, unit: 'g', note: 'Approx. 5–6 yolks, room temp' },
      { id: 'ing_302', name: 'Fine Granulated Sugar', quantity: 110, unit: 'g', note: 'Divided 50/50 milk & yolks' },
      { id: 'ing_303', name: 'Cornstarch (Sifted)', quantity: 42, unit: 'g', note: 'Thickening stabilizer' },
      { id: 'ing_304', name: 'Unsalted Butter (Diced)', quantity: 40, unit: 'g', note: 'Cold, emulsified off-heat' },
      { id: 'ing_305', name: 'Madagascar Vanilla Bean Pod', quantity: 1, unit: 'pcs', note: 'Split & seeds scraped' },
      { id: 'ing_306', name: 'Fine Sea Salt', quantity: 1.5, unit: 'g', note: 'Balances sweetness' },
    ],
    preppingProcess: [
      { step: 'Split Madagascar Vanilla Bean Pod lengthwise, scrape seeds with back of paring knife, and add both seeds and pod to Whole Milk with half the sugar.', time: '4 mins' },
      { step: 'In a medium mixing bowl, whisk Large Egg Yolks, remaining sugar, and Fine Sea Salt until pale and ribbony.', time: '3 mins' },
      { step: 'Sift Cornstarch into the yolk mixture and whisk until completely smooth and lump-free.', time: '2 mins' },
      { step: 'Prepare a shallow gastronorm pan lined with plastic wrap in the blast chiller or ice bath for rapid cooling.', time: '3 mins' },
    ],
    servingProcedure: [
      { step: 'Bring vanilla milk just to a simmer over medium heat, remove vanilla pod, and slowly ladle 1/3 hot milk into yolk mixture while whisking constantly to temper.', time: '3 mins' },
      { step: 'Return tempered mixture to saucepan over medium heat and whisk vigorously in figure-eight motions until thick bubbles burst for 60 seconds.', time: '4 mins' },
      { step: 'Remove from heat immediately and whisk in cold diced Unsalted Butter until glossy and velvety.', time: '2 mins' },
      { step: 'Spread into chilled pan, press plastic wrap directly onto surface to prevent skin formation, and chill to 4°C before piping into tarts, éclairs, or choux.', time: '2 hrs' },
    ],
    updatedAt: '2026-11-28T00:00:00.000Z',
  },
];

function mapRowToRecipe(row: Record<string, unknown>): Recipe {
  return {
    id: String(row.id),
    title: String(row.title),
    category: row.category as Recipe['category'],
    prepTime: String(row.prep_time || ''),
    serviceTime: String(row.service_time || ''),
    baseYieldNote: String(row.base_yield_note || ''),
    baseIngredient: row.base_ingredient as Recipe['baseIngredient'],
    ingredients: Array.isArray(row.ingredients) ? (row.ingredients as Recipe['ingredients']) : [],
    preppingProcess: Array.isArray(row.prepping_process)
      ? (row.prepping_process as Recipe['preppingProcess'])
      : [],
    servingProcedure: Array.isArray(row.serving_procedure)
      ? (row.serving_procedure as Recipe['servingProcedure'])
      : [],
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : '2026-11-28T00:00:00.000Z',
  };
}

export async function getAllRecipes(): Promise<Recipe[]> {
  const sql = getSql();
  const rows = await sql`SELECT * FROM recipes ORDER BY updated_at DESC`;
  return rows.map((r) => mapRowToRecipe(r as Record<string, unknown>));
}

export async function createRecipeRecord(payload: RecipePayload): Promise<Recipe> {
  const sql = getSql();
  const id = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const normalizedIngredients = payload.ingredients.map((ing, idx) => ({
    ...ing,
    id: ing.id || `ing_${Date.now()}_${idx}`,
  }));

  const rows = await sql`
    INSERT INTO recipes (
      id, title, category, prep_time, service_time, base_yield_note,
      base_ingredient, ingredients, prepping_process, serving_procedure, updated_at
    )
    VALUES (
      ${id},
      ${payload.title.trim()},
      ${payload.category},
      ${payload.prepTime || ''},
      ${payload.serviceTime || ''},
      ${payload.baseYieldNote || ''},
      ${JSON.stringify(payload.baseIngredient)}::jsonb,
      ${JSON.stringify(normalizedIngredients)}::jsonb,
      ${JSON.stringify(payload.preppingProcess)}::jsonb,
      ${JSON.stringify(payload.servingProcedure)}::jsonb,
      NOW()
    )
    RETURNING *
  `;

  return mapRowToRecipe(rows[0] as Record<string, unknown>);
}

export async function updateRecipeRecord(
  id: string,
  payload: RecipePayload
): Promise<Recipe | null> {
  const sql = getSql();
  const rows = await sql`
    UPDATE recipes
    SET
      title = ${payload.title.trim()},
      category = ${payload.category},
      prep_time = ${payload.prepTime || ''},
      service_time = ${payload.serviceTime || ''},
      base_yield_note = ${payload.baseYieldNote || ''},
      base_ingredient = ${JSON.stringify(payload.baseIngredient)}::jsonb,
      ingredients = ${JSON.stringify(payload.ingredients)}::jsonb,
      prepping_process = ${JSON.stringify(payload.preppingProcess)}::jsonb,
      serving_procedure = ${JSON.stringify(payload.servingProcedure)}::jsonb,
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;

  if (rows.length === 0) return null;
  return mapRowToRecipe(rows[0] as Record<string, unknown>);
}

export async function deleteRecipeRecord(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`DELETE FROM recipes WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function replaceAllRecipes(recipes: Recipe[]): Promise<Recipe[]> {
  const sql = getSql();
  await sql`DELETE FROM recipes`;
  for (let i = 0; i < recipes.length; i++) {
    const r = recipes[i];
    const id = r.id || `rec_${Date.now()}_${i}`;
    await sql`
      INSERT INTO recipes (
        id, title, category, prep_time, service_time, base_yield_note,
        base_ingredient, ingredients, prepping_process, serving_procedure, updated_at
      )
      VALUES (
        ${id},
        ${r.title.trim()},
        ${r.category},
        ${r.prepTime || ''},
        ${r.serviceTime || ''},
        ${r.baseYieldNote || ''},
        ${JSON.stringify(r.baseIngredient)}::jsonb,
        ${JSON.stringify(r.ingredients || [])}::jsonb,
        ${JSON.stringify(r.preppingProcess || [])}::jsonb,
        ${JSON.stringify(r.servingProcedure || [])}::jsonb,
        NOW()
      )
    `;
  }
  return getAllRecipes();
}

export async function resetRecipesToDefault(): Promise<Recipe[]> {
  return replaceAllRecipes(DEFAULT_SAMPLE_RECIPES);
}
import { Recipe } from "./types";

export function formatScaledQuantity(
  rawQty: number,
  unit: string,
  autoConvertUnits = true,
): { value: string; unit: string } {
  if (isNaN(rawQty) || rawQty < 0) return { value: "0", unit };

  let qty = rawQty;
  let displayUnit = unit;

  if (autoConvertUnits) {
    if (unit === "g" && qty >= 1000) {
      qty = qty / 1000;
      displayUnit = "kg";
    } else if (unit === "kg" && qty > 0 && qty < 0.25) {
      qty = qty * 1000;
      displayUnit = "g";
    } else if (unit === "ml" && qty >= 1000) {
      qty = qty / 1000;
      displayUnit = "L";
    } else if (unit === "L" && qty > 0 && qty < 0.25) {
      qty = qty * 1000;
      displayUnit = "ml";
    }
  }

  let formatted: string;
  if (qty === 0) {
    formatted = "0";
  } else if (qty < 10) {
    formatted = Number(qty.toFixed(2)).toString();
  } else {
    formatted = Number(qty.toFixed(1)).toString();
  }

  return { value: formatted, unit: displayUnit };
}

export function computeScaledRecipe(
  recipe: Recipe,
  targetBaseQty: number,
  autoConvertUnits = true,
) {
  const baseOrigQty = parseFloat(String(recipe.baseIngredient.quantity)) || 1;
  const safeTargetQty = Math.max(0, parseFloat(String(targetBaseQty)) || 0);
  const multiplier = safeTargetQty / baseOrigQty;

  const scaledBaseDisplay = formatScaledQuantity(
    safeTargetQty,
    recipe.baseIngredient.unit,
    autoConvertUnits,
  );

  const scaledIngredients = recipe.ingredients.map((ing) => {
    const origQty = parseFloat(String(ing.quantity)) || 0;
    const ratioPerBaseUnit = origQty / baseOrigQty;
    const exactScaledQty = origQty * multiplier;
    const display = formatScaledQuantity(
      exactScaledQty,
      ing.unit,
      autoConvertUnits,
    );

    return {
      ...ing,
      origQty,
      ratioPerBaseUnit,
      exactScaledQty,
      displayValue: display.value,
      displayUnit: display.unit,
    };
  });

  return {
    multiplier,
    targetBaseQty: safeTargetQty,
    scaledBaseDisplay,
    scaledIngredients,
  };
}

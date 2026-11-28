import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  createRecipeRecord,
  getAllRecipes,
  replaceAllRecipes,
  resetRecipesToDefault,
} from "@/lib/store";
import { Recipe, RecipePayload } from "@/lib/types";

export async function GET() {
  const recipes = await getAllRecipes();
  return NextResponse.json(recipes);
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin login required to upload recipes." },
      { status: 401 },
    );
  }

  const body = await req.json().catch(() => null);

  // Support bulk import or reset actions via POST payload
  if (body?.action === "reset_defaults") {
    const resetList = await resetRecipesToDefault();
    return NextResponse.json(resetList);
  }

  if (body?.action === "bulk_import" && Array.isArray(body?.recipes)) {
    const imported = await replaceAllRecipes(body.recipes as Recipe[]);
    return NextResponse.json(imported);
  }

  const payload = body as RecipePayload | null;
  if (
    !payload?.title?.trim() ||
    !payload?.baseIngredient?.name?.trim() ||
    Number(payload?.baseIngredient?.quantity) <= 0
  ) {
    return NextResponse.json(
      {
        error:
          "Recipe title and a valid base ingredient quantity are required.",
      },
      { status: 400 },
    );
  }

  const created = await createRecipeRecord(payload);
  return NextResponse.json(created, { status: 201 });
}

import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteRecipeRecord, updateRecipeRecord } from "@/lib/store";
import { RecipePayload } from "@/lib/types";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin login required to edit recipes." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => null)) as RecipePayload | null;
  if (
    !body?.title?.trim() ||
    !body?.baseIngredient?.name?.trim() ||
    Number(body?.baseIngredient?.quantity) <= 0
  ) {
    return NextResponse.json(
      { error: "Invalid recipe or base ingredient data." },
      { status: 400 },
    );
  }

  const updated = await updateRecipeRecord(id, body);
  if (!updated) {
    return NextResponse.json({ error: "Recipe not found." }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin login required to delete recipes." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const deleted = await deleteRecipeRecord(id);
  if (!deleted) {
    return NextResponse.json({ error: "Recipe not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}

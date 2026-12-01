import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { FIXED_CATEGORIES } from "@/lib/categories";

async function syncFixedCategories() {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  for (let i = 0; i < FIXED_CATEGORIES.length; i++) {
    const name = FIXED_CATEGORIES[i];
    const id = `cat_fixed_${i + 1}`;
    await sql`
      INSERT INTO categories (id, name)
      VALUES (${id}, ${name})
      ON CONFLICT (name) DO UPDATE SET id = EXCLUDED.id
    `;
  }

  return FIXED_CATEGORIES.map((name, index) => ({
    id: `cat_fixed_${index + 1}`,
    name,
  }));
}

export async function GET() {
  try {
    const list = await syncFixedCategories();
    return NextResponse.json(list);
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json(
      FIXED_CATEGORIES.map((name, index) => ({
        id: `cat_fixed_${index + 1}`,
        name,
      })),
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { error: "Categories are fixed and cannot be added." },
    { status: 400 },
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Categories are fixed and cannot be deleted." },
    { status: 400 },
  );
}
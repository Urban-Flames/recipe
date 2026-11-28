import { NextRequest, NextResponse } from 'next/server';
import { getSql } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

const DEFAULT_CATEGORIES = [
  'Baking',
  'Mains',
  'Pastry & Dessert',
  'Sauces & Bases',
  'Drinks',
];

async function ensureCategoriesTable() {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const existing = await sql`SELECT COUNT(*)::int AS count FROM categories`;
  if ((existing[0]?.count ?? 0) === 0) {
    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      const name = DEFAULT_CATEGORIES[i];
      const defaultId = `cat_default_${i + 1}`;
      await sql`
        INSERT INTO categories (id, name)
        VALUES (${defaultId}, ${name})
        ON CONFLICT (name) DO NOTHING
      `;
    }
  }
}

export async function GET() {
  try {
    await ensureCategoriesTable();
    const sql = getSql();
    const rows = await sql`SELECT id, name FROM categories ORDER BY name ASC`;
    return NextResponse.json(
      rows.map((r) => ({ id: String(r.id), name: String(r.name) })),
    );
  } catch (err) {
    console.error('GET /api/categories error:', err);
    return NextResponse.json(
      { error: 'Failed to load categories' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    if (!name) {
      return NextResponse.json(
        { error: 'Category name is required' },
        { status: 400 },
      );
    }

    await ensureCategoriesTable();
    const sql = getSql();
    const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const rows = await sql`
      INSERT INTO categories (id, name)
      VALUES (${id}, ${name})
      ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, name
    `;

    return NextResponse.json(
      { id: String(rows[0].id), name: String(rows[0].name) },
      { status: 201 },
    );
  } catch (err) {
    console.error('POST /api/categories error:', err);
    return NextResponse.json(
      { error: 'Failed to save category to database' },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json(
        { error: 'Category id is required' },
        { status: 400 },
      );
    }

    await ensureCategoriesTable();
    const sql = getSql();
    await sql`DELETE FROM categories WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/categories error:', err);
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 },
    );
  }
}
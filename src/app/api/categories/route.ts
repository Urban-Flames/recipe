import { NextResponse } from 'next/server';
import { getSql } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, name FROM categories ORDER BY name ASC`;
    return NextResponse.json(rows);
  } catch (err) {
    console.error('GET /api/categories error:', err);
    return NextResponse.json({ error: 'Failed to load categories.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    const cleanName = String(body?.name || '').trim();
    if (!cleanName) {
      return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
    }

    const sql = getSql();
    const existing = await sql`
      SELECT id, name FROM categories WHERE LOWER(name) = LOWER(${cleanName}) LIMIT 1
    `;
    if (existing.length > 0) {
      return NextResponse.json(existing[0], { status: 200 });
    }

    const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const inserted = await sql`
      INSERT INTO categories (id, name)
      VALUES (${id}, ${cleanName})
      RETURNING id, name
    `;

    return NextResponse.json(inserted[0], { status: 201 });
  } catch (err) {
    console.error('POST /api/categories error:', err);
    return NextResponse.json({ error: 'Failed to create category.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Category id is required.' }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`DELETE FROM categories WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/categories error:', err);
    return NextResponse.json({ error: 'Failed to delete category.' }, { status: 500 });
  }
}
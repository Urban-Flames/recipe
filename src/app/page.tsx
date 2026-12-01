import React, { Suspense } from 'react';
import { getAllRecipes } from '@/lib/store';
import { getAdminSession } from '@/lib/auth';
import { getSql } from '@/lib/db';
import { CategoryRecord } from '@/lib/types';
import { FIXED_CATEGORIES } from '@/lib/categories';
import RatioKitchenApp from '@/components/RatioKitchenApp';

function buildFixedCategories(): CategoryRecord[] {
  return FIXED_CATEGORIES.map((name, index) => ({
    id: `cat_fixed_${index + 1}`,
    name,
  }));
}

async function getCategories(): Promise<CategoryRecord[]> {
  const fallback = buildFixedCategories();
  try {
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

    const rows = await sql`SELECT id, name FROM categories ORDER BY name ASC`;
    if (rows.length === 0) return fallback;

    const byName = new Map(
      rows.map((r) => [String(r.name).trim().toLowerCase(), String(r.id)]),
    );

    return FIXED_CATEGORIES.map((name, index) => ({
      id: byName.get(name.toLowerCase()) || `cat_fixed_${index + 1}`,
      name,
    }));
  } catch {
    return fallback;
  }
}

async function KitchenLoader() {
  const [recipes, session, categories] = await Promise.all([
    getAllRecipes(),
    getAdminSession(),
    getCategories(),
  ]);

  return (
    <RatioKitchenApp
      initialRecipes={recipes}
      initialCategories={categories}
      initialAdminUser={session ? session.username : null}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-100 flex items-center justify-center text-sm font-semibold text-slate-600">
          Loading RatioKitchen...
        </div>
      }
    >
      <KitchenLoader />
    </Suspense>
  );
}
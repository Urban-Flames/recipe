import React, { Suspense } from 'react';
import { getAllRecipes } from '@/lib/store';
import { getAdminSession } from '@/lib/auth';
import { getSql } from '@/lib/db';
import { CategoryRecord } from '@/lib/types';
import RatioKitchenApp from '@/components/RatioKitchenApp';

async function getCategories(): Promise<CategoryRecord[]> {
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, name FROM categories ORDER BY name ASC`;
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
    }));
  } catch {
    return [];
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
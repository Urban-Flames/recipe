import React, { Suspense } from 'react';
import { getAllRecipes } from '@/lib/store';
import { getAdminSession } from '@/lib/auth';
import RatioKitchenApp from '@/components/RatioKitchenApp';

async function KitchenLoader() {
  const [recipes, session] = await Promise.all([
    getAllRecipes(),
    getAdminSession(),
  ]);

  return (
    <RatioKitchenApp
      initialRecipes={recipes}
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
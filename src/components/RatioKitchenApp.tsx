'use client';

import React, { useMemo, useState } from 'react';
import { CategoryRecord, Recipe } from '@/lib/types';
import { FIXED_CATEGORIES } from '@/lib/categories';
import FrontEndScaler from './FrontEndScaler';
import AdminDashboard from './AdminDashboard';
import RecipeBuilderModal from './RecipeBuilderModal';
import AdminLoginModal from './AdminLoginModal';

interface RatioKitchenAppProps {
  initialRecipes: Recipe[];
  initialCategories: CategoryRecord[];
  initialAdminUser: string | null;
}

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function RatioKitchenApp({
  initialRecipes,
  initialCategories,
  initialAdminUser,
}: RatioKitchenAppProps) {
  const fixedCategoryRecords = useMemo<CategoryRecord[]>(
    () =>
      FIXED_CATEGORIES.map((name, index) => {
        const matched = initialCategories.find(
          (c) => c.name.trim().toLowerCase() === name.toLowerCase(),
        );
        return {
          id: matched?.id || `cat_fixed_${index + 1}`,
          name,
        };
      }),
    [initialCategories],
  );

  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes);
  const [categories, setCategories] = useState<CategoryRecord[]>(fixedCategoryRecords);
  const [adminUser, setAdminUser] = useState<string | null>(initialAdminUser);
  const [activeView, setActiveView] = useState<'frontend' | 'backend'>('frontend');

  const firstRecipe = initialRecipes[0] || null;
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(
    firstRecipe ? firstRecipe.id : null
  );
  const [targetBaseQty, setTargetBaseQty] = useState<number>(
    firstRecipe ? firstRecipe.baseIngredient.quantity : 1000
  );

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isAdmin = Boolean(adminUser);
  const selectedRecipe =
    recipes.find((r) => r.id === selectedRecipeId) || recipes[0] || null;

  function showToast(message: string, type: 'success' | 'error' | 'info' = 'success') {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }

  function handleSelectRecipe(id: string) {
    const found = recipes.find((r) => r.id === id);
    if (!found) return;
    setSelectedRecipeId(found.id);
    setTargetBaseQty(found.baseIngredient.quantity);
  }

  function handleOpenInScaler(id: string) {
    handleSelectRecipe(id);
    setActiveView('frontend');
  }

  function handleSwitchToBackend() {
    if (!isAdmin) {
      showToast('Admin login required to upload or edit recipes.', 'info');
      setIsLoginModalOpen(true);
      return;
    }
    setActiveView('backend');
  }

  function handleOpenNewRecipe() {
    if (!isAdmin) {
      showToast('Admin login required to create a recipe.', 'info');
      setIsLoginModalOpen(true);
      return;
    }
    setEditingRecipe(null);
    setIsBuilderOpen(true);
  }

  function handleEditRecipe(recipe: Recipe) {
    if (!isAdmin) {
      showToast('Admin login required to edit a recipe.', 'info');
      setIsLoginModalOpen(true);
      return;
    }
    setEditingRecipe(recipe);
    setIsBuilderOpen(true);
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAdminUser(null);
    setActiveView('frontend');
    showToast('Signed out of Admin mode', 'info');
  }

  function handleRecipeSaved(saved: Recipe, isEdit: boolean) {
    setRecipes((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      if (exists) {
        return prev.map((r) => (r.id === saved.id ? saved : r));
      }
      return [saved, ...prev];
    });
    setSelectedRecipeId(saved.id);
    setTargetBaseQty(saved.baseIngredient.quantity);
    showToast(
      isEdit ? 'Recipe & procedures updated!' : 'New recipe published to kitchen!'
    );
  }

  function handleCategoriesChange(next: CategoryRecord[]) {
    setCategories(
      FIXED_CATEGORIES.map((name, index) => {
        const matched = next.find(
          (c) => c.name.trim().toLowerCase() === name.toLowerCase(),
        );
        return {
          id: matched?.id || `cat_fixed_${index + 1}`,
          name,
        };
      }),
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-100 text-slate-800">
      {/* Top Navigation Header */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Identity */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0 font-mono font-extrabold text-sm">
              RK
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                  RatioKitchen
                </h1>
                <span className="hidden xs:inline-flex sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {isAdmin ? 'Admin Write Access' : 'View & Scale Mode'}
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Base-Ingredient Production Scaler &amp; Kitchen SOPs
              </p>
            </div>
          </div>

          {/* Dual-View Mode Switcher */}
          <nav className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200/80 order-3 sm:order-2 w-full sm:w-auto justify-center">
            <button
              type="button"
              onClick={() => setActiveView('frontend')}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                activeView === 'frontend'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Front-End Scaler</span>
            </button>
            <button
              type="button"
              onClick={handleSwitchToBackend}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                activeView === 'backend'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Recipe Builder &amp; Admin</span>
            </button>
          </nav>

          {/* Right Auth & Admin Actions */}
          <div className="flex items-center gap-2 order-2 sm:order-3 shrink-0">
            {isAdmin && (
              <>
                <span className="hidden md:inline-flex items-center px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold bg-slate-900 text-amber-300">
                  {adminUser}
                </span>
                <button
                  type="button"
                  onClick={handleOpenNewRecipe}
                  className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 whitespace-nowrap shadow-sm transition"
                >
                  <span>+ New</span>
                  <span className="hidden sm:inline">Recipe</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 border border-stone-300 whitespace-nowrap transition"
                >
                  <span>Logout</span>
                </button>
              </>
            )}

            {!isAdmin && (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 min-h-10 sm:min-h-11 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 whitespace-nowrap transition"
              >
                <span className="hidden sm:inline">Admin</span>
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main id="mainWorkspace" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeView === 'frontend' ? (
          <FrontEndScaler
            recipes={recipes}
            categories={categories}
            selectedRecipe={selectedRecipe}
            targetBaseQty={targetBaseQty}
            onSelectRecipe={handleSelectRecipe}
            onChangeTargetQty={setTargetBaseQty}
            onOpenNewRecipe={handleOpenNewRecipe}
            onToast={showToast}
          />
        ) : (
          <AdminDashboard
            recipes={recipes}
            categories={categories}
            adminUsername={adminUser || 'admin'}
            onCreateNew={handleOpenNewRecipe}
            onEditRecipe={handleEditRecipe}
            onOpenInScaler={handleOpenInScaler}
            onRefreshRecipes={(next) => {
              setRecipes(next);
              if (next.length > 0 && !next.some((r) => r.id === selectedRecipeId)) {
                setSelectedRecipeId(next[0].id);
                setTargetBaseQty(next[0].baseIngredient.quantity);
              }
            }}
            onCategoriesChange={handleCategoriesChange}
            onRequireAuth={() => {
              setAdminUser(null);
              setActiveView('frontend');
              setIsLoginModalOpen(true);
            }}
            onToast={showToast}
          />
        )}
      </main>

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={(username) => {
          setAdminUser(username);
          setActiveView('backend');
          showToast(`Signed in as ${username}`);
        }}
      />

      {/* Recipe Builder / Editor Modal */}
      <RecipeBuilderModal
        isOpen={isBuilderOpen}
        editingRecipe={editingRecipe}
        categories={categories}
        onClose={() => {
          setIsBuilderOpen(false);
          setEditingRecipe(null);
        }}
        onSaved={handleRecipeSaved}
        onRequireAuth={() => {
          setAdminUser(null);
          setActiveView('frontend');
          setIsLoginModalOpen(true);
        }}
        onToast={showToast}
      />

      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => {
          const styleClass =
            t.type === 'error'
              ? 'bg-red-600 text-white'
              : t.type === 'info'
              ? 'bg-slate-800 text-white'
              : 'bg-emerald-600 text-white';
          return (
            <div
              key={t.id}
              className={`${styleClass} px-4 py-3 rounded-xl shadow-lg text-sm font-medium pointer-events-auto`}
            >
              {t.message}
            </div>
          );
        })}
      </div>
    </div>
  );
}
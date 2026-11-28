"use client";

import React, { useState } from "react";
import { CategoryRecord, Recipe } from "@/lib/types";

interface AdminDashboardProps {
  recipes: Recipe[];
  categories: CategoryRecord[];
  adminUsername: string;
  onCreateNew: () => void;
  onEditRecipe: (recipe: Recipe) => void;
  onOpenInScaler: (recipeId: string) => void;
  onRefreshRecipes: (next: Recipe[]) => void;
  onCategoriesChange: (next: CategoryRecord[]) => void;
  onRequireAuth: () => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

const FALLBACK_CATEGORY_NAMES = [
  "Baking",
  "Mains",
  "Pastry & Dessert",
  "Sauces & Bases",
  "Drinks",
];

export default function AdminDashboard({
  recipes,
  categories,
  adminUsername,
  onCreateNew,
  onEditRecipe,
  onOpenInScaler,
  onRefreshRecipes,
  onCategoriesChange,
  onRequireAuth,
  onToast,
}: AdminDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  const categoryNames =
    categories.length > 0
      ? categories.map((c) => c.name)
      : FALLBACK_CATEGORY_NAMES;
  const filterCategories = ["All", ...categoryNames];

  const q = searchQuery.trim().toLowerCase();
  const filtered = recipes.filter((r) => {
    const matchesCat =
      activeCategory === "All" || r.category === activeCategory;
    const matchesQuery =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.baseIngredient.name.toLowerCase().includes(q) ||
      r.ingredients.some((i) => i.name.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setAddingCategory(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (res.status === 401) {
        onRequireAuth();
        return;
      }
      if (!res.ok) {
        onToast("Could not add category", "error");
        return;
      }
      const created: CategoryRecord = await res.json();
      if (!categories.some((c) => c.id === created.id)) {
        onCategoriesChange([...categories, created]);
      }
      setNewCategoryName("");
      onToast(`Category "${created.name}" added`);
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleDeleteCategory(cat: CategoryRecord) {
    const res = await fetch(`/api/categories?id=${encodeURIComponent(cat.id)}`, {
      method: "DELETE",
    });
    if (res.status === 401) {
      onRequireAuth();
      return;
    }
    if (!res.ok) {
      onToast("Failed to remove category", "error");
      return;
    }
    onCategoriesChange(categories.filter((c) => c.id !== cat.id));
    if (activeCategory === cat.name) setActiveCategory("All");
    onToast(`Removed category "${cat.name}"`, "info");
  }

  async function handleDuplicate(recipe: Recipe) {
    setBusyId(recipe.id);
    try {
      const copyPayload = {
        title: `${recipe.title} (Copy)`,
        category: recipe.category,
        prepTime: recipe.prepTime || "",
        serviceTime: recipe.serviceTime || "",
        baseYieldNote: recipe.baseYieldNote || "",
        baseIngredient: { ...recipe.baseIngredient },
        ingredients: recipe.ingredients.map((i, idx) => ({
          ...i,
          id: `ing_${Date.now()}_${idx}`,
        })),
        preppingProcess: recipe.preppingProcess.map((p) => ({ ...p })),
        servingProcedure: recipe.servingProcedure.map((s) => ({ ...s })),
      };

      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(copyPayload),
      });

      if (res.status === 401) {
        onRequireAuth();
        return;
      }

      if (!res.ok) {
        onToast("Failed to duplicate recipe", "error");
        return;
      }

      const listRes = await fetch("/api/recipes");
      if (listRes.ok) onRefreshRecipes(await listRes.json());
      onToast(`Duplicated "${recipe.title}"`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(recipe: Recipe) {
    setBusyId(recipe.id);
    try {
      const res = await fetch(`/api/recipes/${recipe.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        onRequireAuth();
        return;
      }
      if (!res.ok) {
        onToast("Failed to delete recipe", "error");
        return;
      }
      const listRes = await fetch("/api/recipes");
      if (listRes.ok) onRefreshRecipes(await listRes.json());
      onToast("Recipe deleted", "info");
    } finally {
      setBusyId(null);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(recipes, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ratiokitchen_recipes_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast("Recipes exported as JSON");
  }

  async function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("Invalid JSON");

      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_import", recipes: parsed }),
      });

      if (res.status === 401) {
        onRequireAuth();
        return;
      }
      if (!res.ok) {
        onToast("Import failed", "error");
        return;
      }
      onRefreshRecipes(await res.json());
      onToast("Imported recipes into store!");
    } catch {
      onToast("Invalid JSON file", "error");
    } finally {
      e.target.value = "";
    }
  }

  async function handleResetSamples() {
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_defaults" }),
    });
    if (res.status === 401) {
      onRequireAuth();
      return;
    }
    if (res.ok) {
      onRefreshRecipes(await res.json());
      onToast("Default sample recipes restored");
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-slate-900 text-white">
                Admin Recipe &amp; SOP Manager
              </span>
              <span className="text-xs font-mono text-emerald-700 font-semibold">
                Signed in as {adminUsername}
              </span>
              <span className="text-xs font-mono text-slate-500">
                • {recipes.length} Recipes
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              Recipe Builder &amp; Standard Operating Procedures
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Only authenticated admins can upload, edit, or remove recipes,
              categories, prepping steps, and serving procedures.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-10 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 transition"
            >
              Export JSON
            </button>

            <label className="cursor-pointer inline-flex items-center justify-center min-h-10 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 transition">
              Import JSON
              <input
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleResetSamples}
              className="min-h-10 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-stone-100 hover:bg-red-50 hover:text-red-700 transition"
            >
              Reset Samples
            </button>

            <button
              type="button"
              onClick={onCreateNew}
              className="min-h-10 px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition"
            >
              + Create Recipe
            </button>
          </div>
        </div>

        {/* Dynamic Category Manager */}
        <form
          onSubmit={handleAddCategory}
          className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 mr-1">
              Categories:
            </span>
            {categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-950 border border-amber-200"
              >
                <span>{cat.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  className="min-w-5 min-h-5 text-amber-700 hover:text-red-600 font-bold leading-none flex items-center justify-center"
                  title={`Remove ${cat.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 sm:w-48 min-h-10 px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
            />
            <button
              type="submit"
              disabled={addingCategory}
              className="min-h-10 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-amber-600 whitespace-nowrap transition"
            >
              {addingCategory ? "Adding..." : "+ Add Category"}
            </button>
          </div>
        </form>

        {/* Search & Category Filter */}
        <div className="pt-3 border-t border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by recipe name, base ingredient, or item..."
            className="w-full md:max-w-md min-h-10 px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
          />

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {filterCategories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-stone-100 text-slate-600 hover:bg-stone-200"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-700">
            No matching recipes found
          </p>
          <p className="text-xs text-slate-500">
            Adjust your search filter or create a new recipe.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((recipe) => (
            <article
              key={recipe.id}
              className="bg-white rounded-2xl border border-stone-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden"
            >
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-950">
                    {recipe.category}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {recipe.baseYieldNote || "Standard Batch"}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {recipe.title}
                  </h3>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                    {recipe.prepTime && <span>Prep: {recipe.prepTime}</span>}
                    {recipe.serviceTime && (
                      <span>• Service: {recipe.serviceTime}</span>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                      Main Base Product
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {recipe.baseIngredient.name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-amber-950 bg-amber-200/80 px-2.5 py-1 rounded-lg">
                    {recipe.baseIngredient.quantity}
                    {recipe.baseIngredient.unit}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="bg-stone-50 rounded-xl p-2 border border-stone-100">
                    <div className="font-mono text-sm font-extrabold text-slate-800">
                      {recipe.ingredients.length}
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">
                      Linked Items
                    </div>
                  </div>
                  <div className="bg-sky-50/70 rounded-xl p-2 border border-sky-100">
                    <div className="font-mono text-sm font-extrabold text-sky-900">
                      {recipe.preppingProcess.length}
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-sky-700">
                      Prep Steps
                    </div>
                  </div>
                  <div className="bg-emerald-50/70 rounded-xl p-2 border border-emerald-100">
                    <div className="font-mono text-sm font-extrabold text-emerald-900">
                      {recipe.servingProcedure.length}
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-emerald-700">
                      Serve Steps
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 bg-stone-50 border-t border-stone-200/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenInScaler(recipe.id)}
                  className="min-h-9 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-amber-600 transition"
                >
                  Open in Scaler
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={busyId === recipe.id}
                    onClick={() => onEditRecipe(recipe)}
                    className="min-h-9 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-amber-100 transition"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === recipe.id}
                    onClick={() => handleDuplicate(recipe)}
                    className="min-h-9 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-sky-100 transition"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    disabled={busyId === recipe.id}
                    onClick={() => handleDelete(recipe)}
                    className="min-h-9 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
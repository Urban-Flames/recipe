"use client";

import React, { useEffect, useState } from "react";
import {
  CategoryRecord,
  ProcessStep,
  Recipe,
  RecipeCategory,
  RecipePayload,
  SecondaryIngredient,
} from "@/lib/types";

interface RecipeBuilderModalProps {
  isOpen: boolean;
  editingRecipe: Recipe | null;
  categories: CategoryRecord[];
  onClose: () => void;
  onSaved: (saved: Recipe, isEdit: boolean) => void;
  onRequireAuth: () => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

const FALLBACK_CATEGORIES = [
  "Baking",
  "Mains",
  "Pastry & Dessert",
  "Sauces & Bases",
  "Drinks",
];

const BASE_UNITS = ["g", "kg", "ml", "L", "pcs", "fillets", "cups", "oz", "lb"];
const ING_UNITS = [
  "g",
  "kg",
  "ml",
  "L",
  "pcs",
  "tbsp",
  "tsp",
  "cups",
  "oz",
  "lb",
  "pinch",
];

export default function RecipeBuilderModal({
  isOpen,
  editingRecipe,
  categories,
  onClose,
  onSaved,
  onRequireAuth,
  onToast,
}: RecipeBuilderModalProps) {
  const categoryOptions: string[] =
    categories.length > 0 ? categories.map((c) => c.name) : FALLBACK_CATEGORIES;

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<RecipeCategory>(categoryOptions[0] || "Baking");
  const [baseYieldNote, setBaseYieldNote] = useState("");
  const [prepTime, setPrepTime] = useState("");
  const [serviceTime, setServiceTime] = useState("");
  const [baseName, setBaseName] = useState("");
  const [baseQty, setBaseQty] = useState<number>(1000);
  const [baseUnit, setBaseUnit] = useState("g");
  const [ingredients, setIngredients] = useState<SecondaryIngredient[]>([]);
  const [preppingProcess, setPreppingProcess] = useState<ProcessStep[]>([]);
  const [servingProcedure, setServingProcedure] = useState<ProcessStep[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    const defaultCat = categoryOptions[0] || "Baking";
    if (editingRecipe) {
      setTitle(editingRecipe.title);
      setCategory(editingRecipe.category || defaultCat);
      setBaseYieldNote(editingRecipe.baseYieldNote || "");
      setPrepTime(editingRecipe.prepTime || "");
      setServiceTime(editingRecipe.serviceTime || "");
      setBaseName(editingRecipe.baseIngredient.name);
      setBaseQty(editingRecipe.baseIngredient.quantity);
      setBaseUnit(editingRecipe.baseIngredient.unit);
      setIngredients(editingRecipe.ingredients.map((i) => ({ ...i })));
      setPreppingProcess(
        editingRecipe.preppingProcess.length > 0
          ? editingRecipe.preppingProcess.map((p) => ({ ...p }))
          : [{ step: "", time: "" }],
      );
      setServingProcedure(
        editingRecipe.servingProcedure.length > 0
          ? editingRecipe.servingProcedure.map((s) => ({ ...s }))
          : [{ step: "", time: "" }],
      );
    } else {
      setTitle("");
      setCategory(defaultCat);
      setBaseYieldNote("");
      setPrepTime("");
      setServiceTime("");
      setBaseName("");
      setBaseQty(500);
      setBaseUnit("g");
      setIngredients([
        {
          id: `ing_init_${Date.now()}_1`,
          name: "",
          quantity: 0,
          unit: "g",
          note: "",
        },
        {
          id: `ing_init_${Date.now()}_2`,
          name: "",
          quantity: 0,
          unit: "g",
          note: "",
        },
      ]);
      setPreppingProcess([{ step: "", time: "" }]);
      setServingProcedure([{ step: "", time: "" }]);
    }
  }, [isOpen, editingRecipe, categories]);

  if (!isOpen) return null;

  const selectChoices =
    editingRecipe?.category && !categoryOptions.includes(editingRecipe.category)
      ? [editingRecipe.category, ...categoryOptions]
      : categoryOptions;

  function formatLiveRatio(qty: number, unit: string) {
    const bQty = Number(baseQty) || 0;
    if (bQty <= 0 || qty <= 0) return "—";
    if (unit === baseUnit) {
      return `${Number(((qty / bQty) * 100).toFixed(1))}%`;
    }
    return `${Number((qty / bQty).toFixed(3))} ${unit}/${baseUnit}`;
  }

  function addIngredientRow() {
    setIngredients((prev) => [
      ...prev,
      {
        id: `ing_${Date.now()}_${prev.length + 1}`,
        name: "",
        quantity: 0,
        unit: "g",
        note: "",
      },
    ]);
  }

  function removeIngredientRow(id: string) {
    if (ingredients.length <= 1) {
      onToast("At least one secondary ingredient row is kept", "info");
      return;
    }
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  }

  function updateIngredient(
    id: string,
    field: keyof SecondaryIngredient,
    value: string | number,
  ) {
    setIngredients((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  }

  function moveStep(
    list: ProcessStep[],
    setter: React.Dispatch<React.SetStateAction<ProcessStep[]>>,
    index: number,
    direction: -1 | 1,
  ) {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setter(copy);
  }

  function removeStep(
    list: ProcessStep[],
    setter: React.Dispatch<React.SetStateAction<ProcessStep[]>>,
    index: number,
  ) {
    setter(list.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const parsedBaseQty = Number(baseQty);
    if (!parsedBaseQty || parsedBaseQty <= 0) {
      setError("Base product quantity must be greater than 0.");
      return;
    }

    const payload: RecipePayload = {
      title: title.trim(),
      category,
      baseYieldNote: baseYieldNote.trim(),
      prepTime: prepTime.trim(),
      serviceTime: serviceTime.trim(),
      baseIngredient: {
        name: baseName.trim(),
        quantity: parsedBaseQty,
        unit: baseUnit,
      },
      ingredients: ingredients
        .map((ing, idx) => ({
          id: ing.id || `ing_${Date.now()}_${idx}`,
          name: ing.name.trim(),
          quantity: Number(ing.quantity) || 0,
          unit: ing.unit,
          note: (ing.note || "").trim(),
        }))
        .filter((ing) => ing.name && ing.quantity > 0),
      preppingProcess: preppingProcess
        .map((p) => ({ step: p.step.trim(), time: (p.time || "").trim() }))
        .filter((p) => p.step),
      servingProcedure: servingProcedure
        .map((s) => ({ step: s.step.trim(), time: (s.time || "").trim() }))
        .filter((s) => s.step),
    };

    setSubmitting(true);
    try {
      const url = editingRecipe
        ? `/api/recipes/${editingRecipe.id}`
        : "/api/recipes";
      const method = editingRecipe ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onClose();
        onRequireAuth();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save recipe.");
      } else {
        onSaved(data, Boolean(editingRecipe));
        onClose();
      }
    } catch {
      setError("Network error while saving recipe.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-2 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
        <div className="px-4 sm:px-6 py-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {editingRecipe
                ? "Edit Recipe & Procedures"
                : "Create New Base-Scaled Recipe"}
            </h2>
            <p className="text-xs text-slate-500">
              Define your Main/Base Product, linked ingredient ratios, prepping
              process, and serving procedure.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-10 min-h-10 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-stone-200/70 transition flex items-center justify-center shrink-0"
          >
            ✕
          </button>
        </div>

        <form
          id="builderForm"
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 flex-1"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Section 1: Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Recipe Name *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Artisan Sourdough Country Loaf"
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 outline-none"
              >
                {selectChoices.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Base Yield / Portions
              </label>
              <input
                type="text"
                value={baseYieldNote}
                onChange={(e) => setBaseYieldNote(e.target.value)}
                placeholder="e.g., 2 Loaves / 4 Portions"
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 outline-none"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Prep Time
              </label>
              <input
                type="text"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder="e.g., 35 mins active + bulk ferment"
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 outline-none"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Cook / Service Time
              </label>
              <input
                type="text"
                value={serviceTime}
                onChange={(e) => setServiceTime(e.target.value)}
                placeholder="e.g., 42 mins bake @ 245°C"
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 outline-none"
              />
            </div>
          </div>

          {/* Section 2: Main / Base Product */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-amber-500 text-white flex items-center justify-center text-xs font-bold">
                  1
                </span>
                <h3 className="text-sm font-bold text-amber-950">
                  Main / Base Product (Anchor Ingredient)
                </h3>
              </div>
              <span className="text-[11px] font-medium text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded-md">
                100% Ratio Reference
              </span>
            </div>
            <p className="text-xs text-amber-800/80">
              All secondary ingredients below will automatically scale relative
              to this item&apos;s base quantity.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-amber-950 mb-1">
                  Base Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={baseName}
                  onChange={(e) => setBaseName(e.target.value)}
                  placeholder="e.g., Unbleached Bread Flour"
                  className="w-full min-h-11 px-3.5 py-2 rounded-xl border border-amber-300 bg-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-amber-950 mb-1">
                  Base Quantity *
                </label>
                <input
                  type="number"
                  required
                  step="any"
                  min="0.01"
                  value={baseQty}
                  onChange={(e) => setBaseQty(parseFloat(e.target.value) || 0)}
                  className="w-full min-h-11 px-3.5 py-2 rounded-xl border border-amber-300 bg-white text-sm font-mono font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-amber-950 mb-1">
                  Unit *
                </label>
                <select
                  value={baseUnit}
                  onChange={(e) => setBaseUnit(e.target.value)}
                  className="w-full min-h-11 px-3.5 py-2 rounded-xl border border-amber-300 bg-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  {BASE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Secondary Linked Ingredients */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Linked Secondary Ingredients
                </h3>
                <p className="text-xs text-slate-500">
                  Live ratio updates automatically relative to the Main Base
                  Product above.
                </p>
              </div>
              <button
                type="button"
                onClick={addIngredientRow}
                className="inline-flex items-center gap-1 min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 shrink-0 transition"
              >
                + Add Ingredient
              </button>
            </div>

            <div className="space-y-2.5">
              {ingredients.map((ing) => (
                <div
                  key={ing.id}
                  className="grid grid-cols-12 gap-2 items-center bg-stone-50 p-2.5 rounded-xl border border-stone-200"
                >
                  <div className="col-span-12 sm:col-span-4">
                    <input
                      type="text"
                      placeholder="Ingredient name *"
                      required
                      value={ing.name}
                      onChange={(e) =>
                        updateIngredient(ing.id, "name", e.target.value)
                      }
                      className="w-full min-h-10 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-medium focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      placeholder="Qty *"
                      required
                      value={ing.quantity || ""}
                      onChange={(e) =>
                        updateIngredient(
                          ing.id,
                          "quantity",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      className="w-full min-h-10 px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-mono font-semibold focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <select
                      value={ing.unit}
                      onChange={(e) =>
                        updateIngredient(ing.id, "unit", e.target.value)
                      }
                      className="w-full min-h-10 px-2 py-2 rounded-lg border border-stone-300 bg-white text-xs font-medium focus:border-amber-500 outline-none"
                    >
                      {ING_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-4 sm:col-span-1 text-center">
                    <span className="inline-block font-mono text-[11px] font-bold text-amber-900 bg-amber-100/80 px-1.5 py-1 rounded">
                      {formatLiveRatio(Number(ing.quantity) || 0, ing.unit)}
                    </span>
                  </div>
                  <div className="col-span-10 sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Prep note"
                      value={ing.note || ""}
                      onChange={(e) =>
                        updateIngredient(ing.id, "note", e.target.value)
                      }
                      className="w-full min-h-10 px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-xs focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeIngredientRow(ing.id)}
                      className="min-w-9 min-h-9 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition flex items-center justify-center"
                      title="Remove item"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Prepping Process */}
          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-sky-950">
                  Prepping Process (Mise en Place &amp; Preparation)
                </h3>
                <p className="text-xs text-sky-800/80">
                  Define sequential steps for scaling, mixing, marinating, or
                  pre-batching.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPreppingProcess((prev) => [
                    ...prev,
                    { step: "", time: "" },
                  ])
                }
                className="inline-flex items-center gap-1 min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold text-sky-900 bg-sky-200/70 hover:bg-sky-200 shrink-0 transition"
              >
                + Add Prep Step
              </button>
            </div>

            <div className="space-y-2">
              {preppingProcess.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2.5 sm:p-2 rounded-xl border border-stone-200"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-stone-100 text-slate-700 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      placeholder="Prepping step instruction..."
                      value={item.step}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPreppingProcess((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, step: val } : s,
                          ),
                        );
                      }}
                      className="flex-1 min-w-0 min-h-10 px-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-8 sm:pl-0">
                    <input
                      type="text"
                      placeholder="Time (e.g. 5m)"
                      value={item.time || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPreppingProcess((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, time: val } : s,
                          ),
                        );
                      }}
                      className="w-24 sm:w-28 min-h-10 px-2.5 py-1.5 rounded-lg border border-stone-200 font-mono text-xs focus:border-amber-500 outline-none"
                    />
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          moveStep(preppingProcess, setPreppingProcess, idx, -1)
                        }
                        className="min-w-8 min-h-8 p-1 text-slate-400 hover:text-slate-700"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          moveStep(preppingProcess, setPreppingProcess, idx, 1)
                        }
                        className="min-w-8 min-h-8 p-1 text-slate-400 hover:text-slate-700"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeStep(preppingProcess, setPreppingProcess, idx)
                        }
                        className="min-w-8 min-h-8 p-1 text-slate-400 hover:text-red-600"
                        title="Remove Step"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Serving Procedure */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-emerald-950">
                  Serving Procedure (Finishing, Plating &amp; Service)
                </h3>
                <p className="text-xs text-emerald-800/80">
                  Define final cooking, temperature checks, garnish, and plating
                  instructions.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setServingProcedure((prev) => [
                    ...prev,
                    { step: "", time: "" },
                  ])
                }
                className="inline-flex items-center gap-1 min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-900 bg-emerald-200/70 hover:bg-emerald-200 shrink-0 transition"
              >
                + Add Serving Step
              </button>
            </div>

            <div className="space-y-2">
              {servingProcedure.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2.5 sm:p-2 rounded-xl border border-stone-200"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-stone-100 text-slate-700 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      placeholder="Serving step instruction..."
                      value={item.step}
                      onChange={(e) => {
                        const val = e.target.value;
                        setServingProcedure((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, step: val } : s,
                          ),
                        );
                      }}
                      className="flex-1 min-w-0 min-h-10 px-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:border-amber-500 outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-8 sm:pl-0">
                    <input
                      type="text"
                      placeholder="Time (e.g. 5m)"
                      value={item.time || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setServingProcedure((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, time: val } : s,
                          ),
                        );
                      }}
                      className="w-24 sm:w-28 min-h-10 px-2.5 py-1.5 rounded-lg border border-stone-200 font-mono text-xs focus:border-amber-500 outline-none"
                    />
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          moveStep(servingProcedure, setServingProcedure, idx, -1)
                        }
                        className="min-w-8 min-h-8 p-1 text-slate-400 hover:text-slate-700"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          moveStep(servingProcedure, setServingProcedure, idx, 1)
                        }
                        className="min-w-8 min-h-8 p-1 text-slate-400 hover:text-slate-700"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeStep(servingProcedure, setServingProcedure, idx)
                        }
                        className="min-w-8 min-h-8 p-1 text-slate-400 hover:text-red-600"
                        title="Remove Step"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>

        <div className="px-4 sm:px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-stone-200/70 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="builderForm"
            disabled={submitting}
            className="min-h-11 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 shadow-sm transition"
          >
            {submitting ? "Saving..." : "Save Recipe to API"}
          </button>
        </div>
      </div>
    </div>
  );
}
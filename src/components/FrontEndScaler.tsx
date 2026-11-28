"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CategoryRecord, Recipe } from "@/lib/types";
import { computeScaledRecipe } from "@/lib/scaling";

interface FrontEndScalerProps {
  recipes: Recipe[];
  categories: CategoryRecord[];
  selectedRecipe: Recipe | null;
  targetBaseQty: number;
  onSelectRecipe: (id: string) => void;
  onChangeTargetQty: (qty: number) => void;
  onOpenNewRecipe: () => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export default function FrontEndScaler({
  recipes,
  categories,
  selectedRecipe,
  targetBaseQty,
  onSelectRecipe,
  onChangeTargetQty,
  onOpenNewRecipe,
  onToast,
}: FrontEndScalerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [autoConvertUnits, setAutoConvertUnits] = useState(true);
  const [checkedIngredients, setCheckedIngredients] = useState<Set<string>>(
    new Set(),
  );
  const [checkedPrepSteps, setCheckedPrepSteps] = useState<Set<number>>(
    new Set(),
  );
  const [checkedServingSteps, setCheckedServingSteps] = useState<Set<number>>(
    new Set(),
  );

  useEffect(() => {
    setCheckedIngredients(new Set());
    setCheckedPrepSteps(new Set());
    setCheckedServingSteps(new Set());
  }, [selectedRecipe?.id]);

  const filterOptions = useMemo(() => {
    const names: string[] = [];
    const seen = new Set<string>();

    for (const c of categories) {
      const name = String(c?.name || "").trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    }

    for (const r of recipes) {
      const name = String(r?.category || "").trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    }

    return ["All", ...names];
  }, [categories, recipes]);

  if (!selectedRecipe) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          No Recipes Available Yet
        </h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          An admin can sign in and add a recipe with a base ingredient, prepping
          process, and serving procedure.
        </p>
        <button
          type="button"
          onClick={onOpenNewRecipe}
          className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 transition"
        >
          + Create Recipe
        </button>
      </div>
    );
  }

  const visibleRecipes =
    selectedCategory === "All"
      ? recipes
      : recipes.filter((r) => r.category === selectedCategory);

  const dropdownRecipes =
    visibleRecipes.length > 0 ? visibleRecipes : recipes;

  const scaled = computeScaledRecipe(
    selectedRecipe,
    targetBaseQty,
    autoConvertUnits,
  );
  const multiplierLabel = `${Number(scaled.multiplier.toFixed(2))}×`;
  const isModified = Math.abs(scaled.multiplier - 1) > 0.001;

  const presets = [
    { label: "0.5×", factor: 0.5 },
    { label: "1× (Base)", factor: 1 },
    { label: "1.5×", factor: 1.5 },
    { label: "2×", factor: 2 },
    { label: "3×", factor: 3 },
    { label: "5×", factor: 5 },
  ];

  function getStepIncrement() {
    const u = selectedRecipe!.baseIngredient.unit;
    if (["g", "ml"].includes(u)) return 50;
    if (["kg", "L", "lb"].includes(u)) return 0.5;
    return 1;
  }

  function toggleInSet<T>(
    setter: React.Dispatch<React.SetStateAction<Set<T>>>,
    key: T,
  ) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleCopyPrepSheet() {
    if (!selectedRecipe) return;
    const lines = [
      "==========================================",
      `KITCHEN PREP & SERVICE SHEET: ${selectedRecipe.title.toUpperCase()}`,
      `Scale Factor: ${Number(scaled.multiplier.toFixed(2))}x | Category: ${selectedRecipe.category}`,
      "==========================================",
      "",
      "[SCALED INGREDIENTS]",
      `• [BASE] ${selectedRecipe.baseIngredient.name}: ${scaled.scaledBaseDisplay.value} ${scaled.scaledBaseDisplay.unit}`,
      ...scaled.scaledIngredients.map(
        (i) =>
          `• ${i.name}: ${i.displayValue} ${i.displayUnit}${i.note ? ` (${i.note})` : ""}`,
      ),
      "",
      "[PREPPING PROCESS]",
      ...selectedRecipe.preppingProcess.map(
        (p, idx) => `${idx + 1}. ${p.step}${p.time ? ` [${p.time}]` : ""}`,
      ),
      "",
      "[SERVING PROCEDURE]",
      ...selectedRecipe.servingProcedure.map(
        (s, idx) => `${idx + 1}. ${s.step}${s.time ? ` [${s.time}]` : ""}`,
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      onToast("Complete Prep & Service Sheet copied to clipboard!");
    } catch {
      onToast("Unable to copy sheet", "error");
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Bar: Category Filter, Quick Recipe Picker Cards & Dropdown */}
      <section className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Station Front-End Calculator
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Select Recipe &amp; Enter Available Main Ingredient Quantity
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto min-w-0">
            <select
              aria-label="Select Recipe"
              value={selectedRecipe.id}
              onChange={(e) => onSelectRecipe(e.target.value)}
              className="w-full sm:w-64 md:w-72 min-w-0 truncate min-h-11 px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-amber-500 outline-none"
            >
              {dropdownRecipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.baseIngredient.name})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyPrepSheet}
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 whitespace-nowrap shrink-0 transition"
              >
                Copy Prep Sheet
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 whitespace-nowrap shrink-0 transition"
              >
                Print Sheet
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1 shrink-0">
            Categories:
          </span>
          {filterOptions.map((catName) => {
            const active = selectedCategory === catName;
            return (
              <button
                key={catName}
                type="button"
                onClick={() => {
                  setSelectedCategory(catName);
                  const matching =
                    catName === "All"
                      ? recipes
                      : recipes.filter((r) => r.category === catName);
                  if (
                    matching.length > 0 &&
                    !matching.some((r) => r.id === selectedRecipe.id)
                  ) {
                    onSelectRecipe(matching[0].id);
                  }
                }}
                className={`min-h-9 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                  active
                    ? "bg-amber-600 text-white shadow-xs"
                    : "bg-stone-100 text-slate-700 hover:bg-stone-200"
                }`}
              >
                {catName}
              </button>
            );
          })}
        </div>

        {visibleRecipes.length === 0 ? (
          <div className="p-6 rounded-xl bg-stone-50 border border-dashed border-stone-300 text-center text-xs text-slate-500">
            No recipes in &ldquo;{selectedCategory}&rdquo; yet. Switch to{" "}
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className="font-bold text-amber-700 underline"
            >
              All
            </button>{" "}
            to view other kitchen items.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleRecipes.map((r) => {
              const active = r.id === selectedRecipe.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRecipe(r.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    active
                      ? "bg-amber-50 border-amber-400 ring-2 ring-amber-400/20"
                      : "bg-stone-50/70 border-stone-200 hover:border-amber-300 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        active
                          ? "bg-amber-500 text-white"
                          : "bg-stone-200/80 text-slate-600"
                      }`}
                    >
                      {r.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 truncate">
                      {r.baseYieldNote || ""}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 mt-1.5 truncate">
                    {r.title}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 flex items-center justify-between">
                    <span className="truncate">
                      Base: <strong>{r.baseIngredient.name}</strong>
                    </span>
                    <span className="font-mono font-semibold text-amber-800 ml-2 shrink-0">
                      {r.baseIngredient.quantity}
                      {r.baseIngredient.unit}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Base Item Input Card */}
      <section className="bg-gradient-to-br from-amber-50 via-orange-50/80 to-amber-100/60 rounded-2xl border-2 border-amber-400 shadow-sm p-4 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-amber-500 text-white shadow-xs">
                Main Base Product Input
              </span>
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white/90 text-slate-700 border border-amber-200">
                {selectedRecipe.category}
              </span>
              {selectedRecipe.prepTime && (
                <span className="text-xs font-medium text-amber-950/80">
                  • Prep: {selectedRecipe.prepTime}
                </span>
              )}
              {selectedRecipe.serviceTime && (
                <span className="text-xs font-medium text-amber-950/80">
                  • Service: {selectedRecipe.serviceTime}
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {selectedRecipe.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700">
              Enter the exact quantity of{" "}
              <strong className="text-amber-950 underline decoration-amber-400 decoration-2">
                {selectedRecipe.baseIngredient.name}
              </strong>{" "}
              you are using (Recipe Standard:{" "}
              <span className="font-mono font-bold">
                {selectedRecipe.baseIngredient.quantity}{" "}
                {selectedRecipe.baseIngredient.unit}
              </span>
              ). All secondary ingredients calculate automatically.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-2.5 w-full lg:w-auto">
            <label
              htmlFor="feTargetBaseInput"
              className="text-xs font-bold uppercase tracking-wider text-amber-950"
            >
              Enter Quantity of {selectedRecipe.baseIngredient.name} (
              {selectedRecipe.baseIngredient.unit})
            </label>
            <div className="flex items-center justify-between bg-white rounded-2xl border-2 border-amber-500 shadow-md p-1.5 w-full sm:w-auto max-w-full">
              <button
                type="button"
                onClick={() =>
                  onChangeTargetQty(
                    Math.max(
                      0,
                      Number((targetBaseQty - getStepIncrement()).toFixed(2)),
                    ),
                  )
                }
                className="w-11 h-11 rounded-xl bg-stone-100 hover:bg-amber-100 text-slate-800 hover:text-amber-950 font-extrabold text-xl flex items-center justify-center shrink-0 transition active:scale-95 no-print"
                title="Decrease Base Quantity"
              >
                −
              </button>
              <div className="flex items-baseline justify-center px-2 sm:px-4 min-w-0 flex-1">
                <input
                  id="feTargetBaseInput"
                  type="number"
                  step="any"
                  min="0"
                  value={targetBaseQty}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onChangeTargetQty(isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  className="w-24 sm:w-36 text-center font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 focus:outline-none tabular-nums"
                />
                <span className="text-sm sm:text-base font-extrabold text-amber-800 ml-1 shrink-0">
                  {selectedRecipe.baseIngredient.unit}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeTargetQty(
                    Number((targetBaseQty + getStepIncrement()).toFixed(2)),
                  )
                }
                className="w-11 h-11 rounded-xl bg-stone-100 hover:bg-amber-100 text-slate-800 hover:text-amber-950 font-extrabold text-xl flex items-center justify-center shrink-0 transition active:scale-95 no-print"
                title="Increase Base Quantity"
              >
                +
              </button>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2.5 text-xs">
              <span className="font-semibold text-slate-700">
                Batch Ratio Multiplier:
              </span>
              <span
                className={`font-mono text-sm font-extrabold px-2.5 py-0.5 rounded-lg ${
                  isModified
                    ? "bg-amber-700 text-white"
                    : "bg-slate-900 text-white"
                }`}
              >
                {multiplierLabel}
              </span>
              {isModified && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeTargetQty(selectedRecipe.baseIngredient.quantity)
                  }
                  className="text-amber-800 hover:underline font-bold no-print"
                >
                  Reset to 1×
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-amber-300/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-amber-950 mr-1">
              Quick Batch Multipliers:
            </span>
            {presets.map((p) => {
              const isCurrent = Math.abs(scaled.multiplier - p.factor) < 0.005;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    onChangeTargetQty(
                      Number(
                        (
                          selectedRecipe.baseIngredient.quantity * p.factor
                        ).toFixed(2),
                      ),
                    )
                  }
                  className={`min-h-9 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition ${
                    isCurrent
                      ? "bg-amber-600 text-white shadow-xs"
                      : "bg-white text-amber-950 border border-amber-300 hover:bg-amber-200/70"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-amber-950 bg-white/80 min-h-10 px-3 py-1.5 rounded-xl border border-amber-200 self-start sm:self-auto">
            <input
              type="checkbox"
              checked={autoConvertUnits}
              onChange={(e) => setAutoConvertUnits(e.target.checked)}
              className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 border-amber-400"
            />
            <span>Smart Unit Conversion (g → kg, ml → L)</span>
          </label>
        </div>
      </section>

      {/* Calculated Ingredients Table */}
      <section className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Calculated Ingredients Required
            </h3>
            <p className="text-xs text-slate-500">
              Formula:{" "}
              <code className="font-mono bg-stone-200/70 px-1.5 py-0.5 rounded text-slate-700">
                (Entered Main Qty ÷ {selectedRecipe.baseIngredient.quantity}
                {selectedRecipe.baseIngredient.unit}) × Ingredient Base Qty
              </code>
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-amber-100 text-amber-950">
            {1 + scaled.scaledIngredients.length} Station Items
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-stone-50/50">
                <th className="py-3 pl-4 sm:pl-5 pr-2 w-10">Done</th>
                <th className="py-3 px-3">Ingredient Name</th>
                <th className="py-3 px-3 hidden sm:table-cell">Base Ratio</th>
                <th className="py-3 px-3 text-right">Scaled Quantity</th>
                <th className="py-3 pl-3 pr-4 sm:pr-5">Prep Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              <tr className="bg-amber-50/50">
                <td className="py-3.5 pl-4 sm:pl-5 pr-2">
                  <input
                    type="checkbox"
                    checked={checkedIngredients.has("base_item")}
                    onChange={() =>
                      toggleInSet<string>(setCheckedIngredients, "base_item")
                    }
                    className="w-4 h-4 rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                </td>
                <td className="py-3.5 px-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`font-extrabold text-slate-900 ${
                        checkedIngredients.has("base_item")
                          ? "line-through opacity-50"
                          : ""
                      }`}
                    >
                      {selectedRecipe.baseIngredient.name}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500 text-white">
                      Main Base
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-3 font-mono text-xs font-bold text-amber-900 hidden sm:table-cell">
                  100% (Anchor)
                </td>
                <td className="py-3.5 px-3 text-right whitespace-nowrap">
                  <span className="inline-block font-mono text-sm sm:text-lg font-extrabold text-amber-950 bg-amber-200/70 px-2.5 py-0.5 rounded-lg tabular-nums">
                    {scaled.scaledBaseDisplay.value}{" "}
                    {scaled.scaledBaseDisplay.unit}
                  </span>
                </td>
                <td className="py-3.5 pl-3 pr-4 sm:pr-5 text-xs font-medium text-amber-900">
                  Base quantity on hand
                </td>
              </tr>

              {scaled.scaledIngredients.map((ing) => {
                const checked = checkedIngredients.has(ing.id);
                const pct = ing.ratioPerBaseUnit * 100;
                const ratioText =
                  ing.unit === selectedRecipe.baseIngredient.unit
                    ? `${Number(pct.toFixed(1))}%`
                    : `${Number(ing.ratioPerBaseUnit.toFixed(3))} ${ing.unit}/${
                        selectedRecipe.baseIngredient.unit
                      }`;

                return (
                  <tr key={ing.id} className="hover:bg-stone-50/90 transition">
                    <td className="py-3.5 pl-4 sm:pl-5 pr-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleInSet<string>(setCheckedIngredients, ing.id)
                        }
                        className="w-4 h-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                    </td>
                    <td
                      className={`py-3.5 px-3 font-semibold text-slate-800 ${
                        checked ? "line-through opacity-50" : ""
                      }`}
                    >
                      <div>{ing.name}</div>
                      <div className="sm:hidden font-mono text-[11px] font-normal text-slate-400 mt-0.5">
                        Ratio: {ratioText}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-slate-500 hidden sm:table-cell">
                      {ratioText}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block font-mono text-sm sm:text-lg font-extrabold ${
                          isModified
                            ? "text-amber-950 bg-amber-100 border border-amber-300/80"
                            : "text-slate-900 bg-stone-100"
                        } px-2.5 py-0.5 rounded-lg tabular-nums`}
                      >
                        {ing.displayValue}{" "}
                        <span className="text-xs font-bold">
                          {ing.displayUnit}
                        </span>
                      </span>
                      {isModified && (
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          Base: {ing.origQty}
                          {ing.unit}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 pr-4 sm:pr-5 text-xs text-slate-600">
                      {ing.note || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Prepping Process & Serving Procedure Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <section className="bg-white rounded-2xl border border-sky-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-4 bg-sky-50/80 border-b border-sky-200/80 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-sky-950">
                Prepping Process
              </h3>
              <p className="text-xs text-sky-800/80">
                Mise en Place &amp; Batch Preparation
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-sky-900 bg-white px-2.5 py-1 rounded-lg border border-sky-200">
              {selectedRecipe.preppingProcess.length} Steps
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-3 flex-1">
            {selectedRecipe.preppingProcess.length === 0 ? (
              <p className="text-sm text-slate-400 italic">
                No prepping process steps defined for this recipe.
              </p>
            ) : (
              selectedRecipe.preppingProcess.map((item, idx) => {
                const isDone = checkedPrepSteps.has(idx);
                return (
                  <label
                    key={idx}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                      isDone
                        ? "bg-stone-50 border-stone-200 opacity-60"
                        : "bg-sky-50/30 border-sky-100 hover:border-sky-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() =>
                        toggleInSet<number>(setCheckedPrepSteps, idx)
                      }
                      className="mt-1 w-4 h-4 rounded border-sky-400 text-sky-600 focus:ring-sky-500 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-sky-800">
                          Prep Step {idx + 1}
                        </span>
                        {item.time && (
                          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-sky-100 text-sky-900">
                            {item.time}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-sm text-slate-700 leading-relaxed ${
                          isDone ? "line-through" : ""
                        }`}
                      >
                        {item.step}
                      </p>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-emerald-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-4 bg-emerald-50/80 border-b border-emerald-200/80 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-emerald-950">
                Serving Procedure
              </h3>
              <p className="text-xs text-emerald-800/80">
                Finishing, Temperature, Garnish &amp; Plating
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-900 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
              {selectedRecipe.servingProcedure.length} Steps
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-3 flex-1">
            {selectedRecipe.servingProcedure.length === 0 ? (
              <p className="text-sm text-slate-400 italic">
                No serving procedure steps defined for this recipe.
              </p>
            ) : (
              selectedRecipe.servingProcedure.map((item, idx) => {
                const isDone = checkedServingSteps.has(idx);
                return (
                  <label
                    key={idx}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                      isDone
                        ? "bg-stone-50 border-stone-200 opacity-60"
                        : "bg-emerald-50/30 border-emerald-100 hover:border-emerald-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() =>
                        toggleInSet<number>(setCheckedServingSteps, idx)
                      }
                      className="mt-1 w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-emerald-800">
                          Service Step {idx + 1}
                        </span>
                        {item.time && (
                          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                            {item.time}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-sm text-slate-700 leading-relaxed ${
                          isDone ? "line-through" : ""
                        }`}
                      >
                        {item.step}
                      </p>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
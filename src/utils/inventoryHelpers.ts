import { Product, ProductComponent } from '../types';

/**
 * Rounds inventory quantities to 3 decimals and clamps negative values to 0.
 */
export function roundStock(qty: number): number {
  if (!Number.isFinite(qty)) return 0;
  return Math.max(0, Number(qty.toFixed(3)));
}

/**
 * Returns true if the product unit represents a weighable item.
 */
export function isWeightUnit(unit?: string): boolean {
  if (!unit) return false;
  const u = unit.trim().toLowerCase();
  return ['kg', 'kilo', 'kilogramo', 'gr', 'g', 'gramo', 'lb', 'libra', 'onz', 'onza'].includes(u);
}

/**
 * Returns true if the product should open the grams/weight scale modal when added.
 */
export function shouldUseWeightScale(product: Product): boolean {
  return Boolean(product.allowWeighGrams || isWeightUnit(product.unit));
}

/**
 * Calculates effective available stock for simple and composite (combo/kit) products.
 * For composite products, stock is limited by the scarcest component:
 * floor(min(component.stock / componentQty)).
 */
export function getEffectiveProductStock(product: Product, allProducts: Product[]): number {
  if (!product.isComposite || !product.components || product.components.length === 0) {
    return roundStock(product.stock);
  }
  const map = new Map(allProducts.map((p) => [p.id, p]));
  let minPossible = Infinity;
  for (const comp of product.components) {
    if (!comp.quantity || comp.quantity <= 0) continue;
    const ing = map.get(comp.productId);
    if (!ing) return 0;
    const availableUnits = Math.floor(roundStock(ing.stock) / comp.quantity + 1e-9);
    if (availableUnits < minPossible) {
      minPossible = availableUnits;
    }
  }
  return minPossible === Infinity ? 0 : Math.max(0, minPossible);
}

/**
 * Calculates effective cost for simple and composite (combo/kit) products.
 */
export function getEffectiveProductCost(product: Product, allProducts: Product[]): number {
  if (!product.isComposite || !product.components || product.components.length === 0) {
    return Number((product.costUSD || 0).toFixed(2));
  }
  const map = new Map(allProducts.map((p) => [p.id, p]));
  const total = product.components.reduce((sum, comp) => {
    const ing = map.get(comp.productId);
    if (!ing) return sum;
    return sum + (ing.costUSD || 0) * (comp.quantity || 0);
  }, 0);
  return Number(total.toFixed(2));
}

/**
 * Accumulates stock deltas across products while automatically expanding composite items
 * into their ingredient deltas (so duplicate ingredients across combos accumulate cleanly).
 *
 * direction: -1 to deduct stock (sale), +1 to restore stock (void/return)
 */
export function applyStockDeltaWithCombos(
  products: Product[],
  items: Array<{
    productId: string;
    quantity: number;
    isComposite?: boolean;
    components?: ProductComponent[];
  }>,
  direction: -1 | 1
): Product[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const deltas = new Map<string, number>();

  for (const item of items) {
    const qty = Number(item.quantity || 0);
    if (qty <= 0) continue;
    const prod = byId.get(item.productId);
    const isComposite = item.isComposite ?? prod?.isComposite;
    const components = item.components ?? prod?.components;

    if (isComposite && components && components.length > 0) {
      for (const comp of components) {
        const compQty = Number(comp.quantity || 0) * qty;
        if (compQty <= 0) continue;
        deltas.set(comp.productId, (deltas.get(comp.productId) || 0) + direction * compQty);
      }
    } else {
      deltas.set(item.productId, (deltas.get(item.productId) || 0) + direction * qty);
    }
  }

  if (deltas.size === 0) return products;

  const now = new Date().toISOString();
  return products.map((p) => {
    const delta = deltas.get(p.id);
    if (delta === undefined || delta === 0) return p;
    return {
      ...p,
      stock: roundStock(p.stock + delta),
      updatedAt: now,
    };
  });
}

/**
 * Calculates weighted average cost after receiving stock in a purchase.
 */
export function calcWeightedAverageCost(
  currentStock: number,
  currentCostUSD: number,
  addedQty: number,
  unitCostUSD: number
): number {
  const safeStock = Math.max(0, Number(currentStock || 0));
  const safeQty = Math.max(0, Number(addedQty || 0));
  const totalQty = safeStock + safeQty;
  if (totalQty <= 0) return Number((unitCostUSD || 0).toFixed(2));
  const avg = (safeStock * (currentCostUSD || 0) + safeQty * (unitCostUSD || 0)) / totalQty;
  return Number(avg.toFixed(2));
}

export const DEFAULT_PRODUCT_CATEGORIES = [
  'Víveres',
  'Charcutería',
  'Bebidas',
  'Limpieza',
  'Cuidado Personal',
  'Golosinas',
  'Panadería',
  'Lácteos',
  'Combos',
  'Otros',
];

export function getAllCategories(products: Product[], customCategories?: string[]): string[] {
  const set = new Set<string>(DEFAULT_PRODUCT_CATEGORIES);
  (customCategories || []).forEach((c) => {
    if (c && c.trim()) set.add(c.trim());
  });
  products.forEach((p) => {
    if (p.category && p.category.trim()) set.add(p.category.trim());
  });
  return Array.from(set);
}

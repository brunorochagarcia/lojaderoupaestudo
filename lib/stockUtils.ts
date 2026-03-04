import { BadgeLevel } from "@/components/stock/StockBadge";

/**
 * Retorna o nível de badge mais crítico entre todas as variantes de um produto.
 * Prioridade: RED > YELLOW > GREEN
 * NUNCA soma ou agrupa quantidades — avalia cada variante individualmente.
 */
export function getMostCriticalBadge(quantities: number[]): BadgeLevel {
  if (quantities.length === 0) return "GREEN";
  if (quantities.some((q) => q <= 5)) return "RED";
  if (quantities.some((q) => q <= 19)) return "YELLOW";
  return "GREEN";
}

export function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value));
}

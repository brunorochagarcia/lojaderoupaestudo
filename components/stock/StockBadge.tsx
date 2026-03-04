import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StockBadgeProps {
  quantity: number;
  compact?: boolean;
  className?: string;
}

function getBadgeConfig(quantity: number) {
  if (quantity <= 5) {
    return { label: quantity <= 0 ? "Esgotado" : "Crítico", variant: "red" as const };
  }
  if (quantity <= 19) {
    return { label: "Baixo", variant: "yellow" as const };
  }
  return { label: "OK", variant: "green" as const };
}

/**
 * Exibe o badge de estoque de UMA variante específica.
 * Nunca recebe quantidade somada de múltiplas variantes.
 */
export function StockBadge({ quantity, compact, className }: StockBadgeProps) {
  const { label, variant } = getBadgeConfig(quantity);

  if (compact) {
    // Apenas o indicador colorido
    return (
      <span
        className={cn(
          "inline-block h-2.5 w-2.5 rounded-full shrink-0",
          variant === "red" && "bg-red-500",
          variant === "yellow" && "bg-yellow-500",
          variant === "green" && "bg-green-500",
          className
        )}
        title={`${label} (${quantity} un.)`}
      />
    );
  }

  return (
    <Badge
      className={cn(
        "text-xs font-medium",
        variant === "red" && "bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300",
        variant === "yellow" && "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-300",
        variant === "green" && "bg-green-100 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300",
        className
      )}
      variant="outline"
    >
      {quantity} un. — {label}
    </Badge>
  );
}

export type BadgeLevel = "RED" | "YELLOW" | "GREEN";

export function getBadgeLevel(quantity: number): BadgeLevel {
  if (quantity <= 5) return "RED";
  if (quantity <= 19) return "YELLOW";
  return "GREEN";
}

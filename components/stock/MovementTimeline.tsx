import { StockMovement, MovementType } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface MovementTimelineProps {
  movements: StockMovement[];
  variantLabel: string;
}

const MOVEMENT_CONFIG: Record<
  MovementType,
  { label: string; icon: typeof ArrowUp; colorClass: string }
> = {
  IN: { label: "Entrada", icon: ArrowUp, colorClass: "text-green-600 bg-green-50 border-green-200" },
  OUT: { label: "Saída", icon: ArrowDown, colorClass: "text-red-600 bg-red-50 border-red-200" },
  ADJUSTMENT: { label: "Ajuste", icon: RefreshCw, colorClass: "text-blue-600 bg-blue-50 border-blue-200" },
};

export function MovementTimeline({ movements, variantLabel }: MovementTimelineProps) {
  if (movements.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        Nenhuma movimentação encontrada para {variantLabel}.
      </div>
    );
  }

  return (
    <div className="divide-y">
      {movements.map((movement) => {
        const config = MOVEMENT_CONFIG[movement.type];
        const Icon = config.icon;
        const isPositive = movement.delta > 0;

        return (
          <div key={movement.id} className="flex items-start gap-3 p-4">
            {/* Icon */}
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                config.colorClass
              )}
            >
              <Icon className="h-4 w-4" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className={cn("text-xs", config.colorClass)}>
                  {config.label}
                </Badge>
                <span className="text-sm font-medium">
                  {movement.quantityBefore} → {movement.quantityAfter} un.
                </span>
                <span
                  className={cn(
                    "text-sm font-semibold",
                    isPositive ? "text-green-600" : "text-red-600"
                  )}
                >
                  ({isPositive ? "+" : ""}{movement.delta})
                </span>
              </div>
              {movement.reason && (
                <p className="mt-0.5 text-xs text-muted-foreground">{movement.reason}</p>
              )}
              <div className="mt-0.5 flex gap-3 text-xs text-muted-foreground">
                <span>
                  {new Intl.DateTimeFormat("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(movement.createdAt))}
                </span>
                {movement.performedBy && <span>por {movement.performedBy}</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

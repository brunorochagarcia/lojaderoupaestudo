"use client";

import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { MovementType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MOVEMENT_CONFIG: Record<
  MovementType,
  { label: string; class: string }
> = {
  IN: { label: "Entrada", class: "bg-green-100 text-green-700 border-green-200" },
  OUT: { label: "Saída", class: "bg-red-100 text-red-700 border-red-200" },
  ADJUSTMENT: { label: "Ajuste", class: "bg-blue-100 text-blue-700 border-blue-200" },
};

interface Movement {
  id: string;
  type: MovementType;
  quantityBefore: number;
  quantityAfter: number;
  delta: number;
  reason: string | null;
  performedBy: string | null;
  createdAt: Date;
  product: { id: string; name: string };
  variant: { id: string; size: string; color: string };
}

interface Product {
  id: string;
  name: string;
}

interface MovementsClientProps {
  movements: Movement[];
  products: Product[];
  total: number;
  page: number;
  pageSize: number;
  filters: {
    productId: string;
    variantId: string;
    type: string;
    startDate: string;
    endDate: string;
  };
}

export function MovementsClient({
  movements,
  products,
  total,
  page,
  pageSize,
  filters,
}: MovementsClientProps) {
  const router = useRouter();
  const pathname = usePathname();

  function buildUrl(updates: Record<string, string>) {
    const params = new URLSearchParams();
    const merged = { ...filters, page: String(page), ...updates };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    return `${pathname}?${params.toString()}`;
  }

  const totalPages = Math.ceil(total / pageSize);
  const hasFilters = !!(filters.productId || filters.type || filters.startDate || filters.endDate);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Movimentações de Estoque</h1>
        <p className="text-sm text-muted-foreground">{total} movimentação(ões) encontrada(s)</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select
          value={filters.productId || "all"}
          onValueChange={(v) =>
            router.push(buildUrl({ productId: v === "all" ? "" : v, variantId: "", page: "1" }))
          }
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Produto" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os produtos</SelectItem>
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.type || "all"}
          onValueChange={(v) =>
            router.push(buildUrl({ type: v === "all" ? "" : v, page: "1" }))
          }
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            <SelectItem value="IN">Entrada</SelectItem>
            <SelectItem value="OUT">Saída</SelectItem>
            <SelectItem value="ADJUSTMENT">Ajuste</SelectItem>
          </SelectContent>
        </Select>

        <Input
          type="date"
          className="w-36"
          value={filters.startDate}
          onChange={(e) => router.push(buildUrl({ startDate: e.target.value, page: "1" }))}
          placeholder="Data início"
        />

        <Input
          type="date"
          className="w-36"
          value={filters.endDate}
          onChange={(e) => router.push(buildUrl({ endDate: e.target.value, page: "1" }))}
          placeholder="Data fim"
        />

        {hasFilters && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push(pathname)}
            title="Limpar filtros"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white dark:bg-gray-900 overflow-hidden">
        {movements.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Nenhuma movimentação encontrada.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 dark:bg-gray-800">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Produto</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Variante</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tipo</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Antes → Depois</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Delta</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Motivo</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Data</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => {
                  const config = MOVEMENT_CONFIG[m.type];
                  const isPositive = m.delta > 0;

                  return (
                    <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3">
                        <Link
                          href={`/products/${m.product.id}`}
                          className="font-medium hover:underline"
                        >
                          {m.product.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {m.variant.size} / {m.variant.color}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={cn("text-xs", config.class)}>
                          {config.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {m.quantityBefore} → {m.quantityAfter}
                      </td>
                      <td className={cn("px-4 py-3 font-semibold", isPositive ? "text-green-600" : "text-red-600")}>
                        {isPositive ? "+" : ""}{m.delta}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.reason ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Intl.DateTimeFormat("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        }).format(new Date(m.createdAt))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Página {page} de {totalPages}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={page <= 1}
              onClick={() => router.push(buildUrl({ page: String(page - 1) }))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={page >= totalPages}
              onClick={() => router.push(buildUrl({ page: String(page + 1) }))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

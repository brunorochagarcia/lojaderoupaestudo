"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Category, Gender, Supplier } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { deleteProduct } from "@/actions/products";
import { getMostCriticalBadge, formatCurrency } from "@/lib/stockUtils";
import { useDebounce } from "@/hooks/useDebounce";
import { toast } from "sonner";
import { Plus, Search, X, Eye, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";

const GENDER_LABELS: Record<Gender, string> = {
  MALE: "Masculino",
  FEMALE: "Feminino",
  UNISEX: "Unissex",
  KIDS: "Infantil",
};

const BADGE_LABELS = {
  RED: { label: "Crítico (≤5)", class: "bg-red-100 text-red-700 border-red-200" },
  YELLOW: { label: "Baixo (6–19)", class: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  GREEN: { label: "OK (>20)", class: "bg-green-100 text-green-700 border-green-200" },
};

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  gender: Gender;
  category: { name: string };
  supplier: { name: string };
  images: { url: string }[];
  variants: { quantity: number }[];
}

interface StockPageClientProps {
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  total: number;
  page: number;
  pageSize: number;
  filters: {
    search: string;
    categoryId: string;
    supplierId: string;
    gender: string;
    badge: string;
    orderBy: string;
    orderDir: string;
  };
}

export function StockPageClient({
  products,
  categories,
  suppliers,
  total,
  page,
  pageSize,
  filters,
}: StockPageClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isPending, startTransition] = useTransition();

  // Navigate with updated params
  function buildUrl(updates: Record<string, string>) {
    const params = new URLSearchParams();
    const merged = {
      search: filters.search,
      categoryId: filters.categoryId,
      supplierId: filters.supplierId,
      gender: filters.gender,
      badge: filters.badge,
      orderBy: filters.orderBy,
      orderDir: filters.orderDir,
      page: String(page),
      ...updates,
    };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    return `${pathname}?${params.toString()}`;
  }

  // Debounced search effect
  useEffect(() => {
    router.push(buildUrl({ search: debouncedSearch, page: "1" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  function clearFilters() {
    setSearchInput("");
    router.push(pathname);
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteProduct(deleteTarget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Produto excluído.");
        router.refresh();
      }
      setDeleteTarget(null);
    });
  }

  const totalPages = Math.ceil(total / pageSize);
  const hasFilters = !!(filters.search || filters.categoryId || filters.supplierId || filters.gender || filters.badge);

  function getBadgeIndicator(quantities: number[]) {
    const level = getMostCriticalBadge(quantities);
    const config = BADGE_LABELS[level];
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="outline" className={`text-xs ${config.class}`}>
              {level === "RED" ? "🔴" : level === "YELLOW" ? "🟡" : "🟢"} {config.label}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Representa a variante com menor estoque</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Estoque</h1>
          <p className="text-sm text-muted-foreground">{total} produto(s) encontrado(s)</p>
        </div>
        <Button asChild>
          <Link href="/products/new">
            <Plus className="mr-2 h-4 w-4" />
            Novo Produto
          </Link>
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Buscar por nome, marca, categoria, fornecedor…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <Select
          value={filters.categoryId || "all"}
          onValueChange={(v) =>
            router.push(buildUrl({ categoryId: v === "all" ? "" : v, page: "1" }))
          }
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.gender || "all"}
          onValueChange={(v) =>
            router.push(buildUrl({ gender: v === "all" ? "" : v, page: "1" }))
          }
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Gênero" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {Object.entries(GENDER_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.supplierId || "all"}
          onValueChange={(v) =>
            router.push(buildUrl({ supplierId: v === "all" ? "" : v, page: "1" }))
          }
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Fornecedor" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os fornecedores</SelectItem>
            {suppliers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.badge || "all"}
          onValueChange={(v) =>
            router.push(buildUrl({ badge: v === "all" ? "" : v, page: "1" }))
          }
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="RED">🔴 Crítico</SelectItem>
            <SelectItem value="YELLOW">🟡 Baixo</SelectItem>
            <SelectItem value="GREEN">🟢 OK</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="icon" onClick={clearFilters} title="Limpar filtros">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white dark:bg-gray-900 overflow-hidden">
        {products.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Nenhum produto encontrado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 dark:bg-gray-800">
                  <th className="w-12 px-4 py-3" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    <button
                      onClick={() =>
                        router.push(
                          buildUrl({
                            orderBy: "name",
                            orderDir:
                              filters.orderBy === "name" && filters.orderDir === "asc"
                                ? "desc"
                                : "asc",
                          })
                        )
                      }
                      className="flex items-center gap-1 hover:text-foreground"
                    >
                      Nome {filters.orderBy === "name" && (filters.orderDir === "asc" ? "↑" : "↓")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Categoria</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Gênero</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    <button
                      onClick={() =>
                        router.push(
                          buildUrl({
                            orderBy: "price",
                            orderDir:
                              filters.orderBy === "price" && filters.orderDir === "asc"
                                ? "desc"
                                : "asc",
                          })
                        )
                      }
                      className="flex items-center gap-1 hover:text-foreground"
                    >
                      Preço {filters.orderBy === "price" && (filters.orderDir === "asc" ? "↑" : "↓")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Ações</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const quantities = product.variants.map((v) => v.quantity);
                  const thumbUrl = product.images[0]?.url;

                  return (
                    <tr
                      key={product.id}
                      className="border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    >
                      <td className="px-4 py-3">
                        <div className="relative h-10 w-10 overflow-hidden rounded-md bg-gray-100">
                          {thumbUrl ? (
                            <Image
                              src={thumbUrl}
                              alt={product.name}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          ) : (
                            <div className="h-full w-full bg-gray-200" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.brand}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {product.category.name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {GENDER_LABELS[product.gender]}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {formatCurrency(Number(product.price))}
                      </td>
                      <td className="px-4 py-3">
                        {getBadgeIndicator(quantities)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" asChild>
                            <Link href={`/products/${product.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button size="icon" variant="ghost" asChild>
                            <Link href={`/products/${product.id}/edit`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteTarget(product)}
                            className="text-red-500 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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

      <ConfirmDialog
        open={!!deleteTarget}
        title="Excluir produto"
        description={`Deseja excluir "${deleteTarget?.name}"? Esta ação é irreversível.`}
        confirmLabel="Excluir"
        isPending={isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

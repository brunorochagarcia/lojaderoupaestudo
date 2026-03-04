"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { StockBadge } from "@/components/stock/StockBadge";
import { Plus, Trash2 } from "lucide-react";

export interface Variant {
  id?: string;
  size: string;
  color: string;
  quantity: number;
}

interface VariantManagerProps {
  variants: Variant[];
  onChange: (variants: Variant[]) => void;
  disabled?: boolean;
}

export function VariantManager({ variants, onChange, disabled }: VariantManagerProps) {
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  function addVariant() {
    onChange([...variants, { size: "", color: "", quantity: 0 }]);
  }

  function updateVariant(index: number, field: keyof Variant, value: string | number) {
    const updated = variants.map((v, i) =>
      i === index ? { ...v, [field]: value } : v
    );
    onChange(updated);
  }

  function confirmDelete(index: number) {
    if (variants[index].id) {
      // Existing variant — show confirmation
      setDeleteIndex(index);
    } else {
      // New variant — remove directly
      onChange(variants.filter((_, i) => i !== index));
    }
  }

  function doDelete() {
    if (deleteIndex === null) return;
    onChange(variants.filter((_, i) => i !== deleteIndex));
    setDeleteIndex(null);
  }

  // Check for duplicate size+color combinations
  function isDuplicate(index: number) {
    const v = variants[index];
    if (!v.size || !v.color) return false;
    return variants.some(
      (other, i) => i !== index && other.size === v.size && other.color === v.color
    );
  }

  const deletingVariant = deleteIndex !== null ? variants[deleteIndex] : null;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="grid grid-cols-[1fr_1fr_100px_40px] gap-2 px-1 text-xs font-medium text-muted-foreground">
        <span>Tamanho *</span>
        <span>Cor *</span>
        <span>Quantidade *</span>
        <span />
      </div>

      {/* Variant rows */}
      {variants.length === 0 ? (
        <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          Nenhuma variante adicionada. Clique em &quot;+ Adicionar&quot; para começar.
        </p>
      ) : (
        <div className="space-y-2">
          {variants.map((variant, index) => {
            const duplicate = isDuplicate(index);
            return (
              <div key={index} className="space-y-1">
                <div className="grid grid-cols-[1fr_1fr_100px_40px] gap-2 items-center">
                  <Input
                    placeholder="ex: P, M, G, 38…"
                    value={variant.size}
                    onChange={(e) => updateVariant(index, "size", e.target.value)}
                    disabled={disabled}
                    className={duplicate ? "border-red-500" : ""}
                  />
                  <Input
                    placeholder="ex: Preto, Azul…"
                    value={variant.color}
                    onChange={(e) => updateVariant(index, "color", e.target.value)}
                    disabled={disabled}
                    className={duplicate ? "border-red-500" : ""}
                  />
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      min={0}
                      value={variant.quantity}
                      onChange={(e) =>
                        updateVariant(index, "quantity", parseInt(e.target.value) || 0)
                      }
                      disabled={disabled}
                    />
                    <StockBadge quantity={variant.quantity} compact />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => confirmDelete(index)}
                    disabled={disabled}
                    className="text-red-500 hover:text-red-600"
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                {duplicate && (
                  <p className="text-xs text-red-500 px-1">
                    Já existe uma variante com este tamanho e cor.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={addVariant}
        disabled={disabled}
      >
        <Plus className="mr-1 h-4 w-4" />
        Adicionar Variante
      </Button>

      <ConfirmDialog
        open={deleteIndex !== null}
        title="Excluir variante"
        description={
          deletingVariant
            ? `Excluir a variante ${deletingVariant.size} / ${deletingVariant.color} irá apagar seu histórico de movimentações. Confirmar?`
            : ""
        }
        confirmLabel="Excluir"
        onConfirm={doDelete}
        onCancel={() => setDeleteIndex(null)}
      />
    </div>
  );
}

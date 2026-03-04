"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { deleteProduct } from "@/actions/products";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

interface ProductDeleteButtonProps {
  productId: string;
  productName: string;
}

export function ProductDeleteButton({ productId, productName }: ProductDeleteButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Produto excluído.");
        router.push("/");
      }
      setOpen(false);
    });
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        <Trash2 className="mr-2 h-4 w-4" />
        Excluir
      </Button>
      <ConfirmDialog
        open={open}
        title="Excluir produto"
        description={`Deseja excluir o produto "${productName}"? Esta ação removerá todas as variantes, imagens e histórico. Não pode ser desfeita.`}
        confirmLabel="Excluir"
        isPending={isPending}
        onConfirm={handleConfirm}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}

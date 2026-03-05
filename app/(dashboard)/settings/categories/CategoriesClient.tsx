"use client";

import { useState, useRef, useTransition } from "react";
import { Category } from "@prisma/client";
import { createCategory, updateCategory, deleteCategory, reorderCategories } from "@/actions/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Check, X, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoriesClientProps {
  initialCategories: Category[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const [categories, setCategories] = useState(initialCategories);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [isPending, startTransition] = useTransition();

  // Drag state
  const dragIndex = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // ─── CRUD ────────────────────────────────────────────────────────────────────

  function handleCreate() {
    if (!newName.trim()) return;
    const formData = new FormData();
    formData.set("name", newName.trim());
    startTransition(async () => {
      const result = await createCategory(formData);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Categoria criada!");
        setNewName("");
        window.location.reload();
      }
    });
  }

  function handleStartEdit(category: Category) {
    setEditingId(category.id);
    setEditingName(category.name);
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditingName("");
  }

  function handleUpdate(id: string) {
    if (!editingName.trim()) return;
    const formData = new FormData();
    formData.set("name", editingName.trim());
    startTransition(async () => {
      const result = await updateCategory(id, formData);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Categoria atualizada!");
        setEditingId(null);
        window.location.reload();
      }
    });
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteCategory(deleteTarget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Categoria excluída.");
        setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      }
      setDeleteTarget(null);
    });
  }

  // ─── Drag-and-drop ───────────────────────────────────────────────────────────

  function handleDragStart(e: React.DragEvent, index: number) {
    e.dataTransfer.setData("text/plain", String(index));
    e.dataTransfer.effectAllowed = "move";
    dragIndex.current = index;
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragIndex.current !== index) setDragOverIndex(index);
  }

  function handleDrop(e: React.DragEvent, index: number) {
    e.preventDefault();
    const from = dragIndex.current;
    if (from === null || from === index) {
      dragIndex.current = null;
      setDragOverIndex(null);
      return;
    }

    const reordered = [...categories];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(index, 0, moved);

    // Optimistic update
    setCategories(reordered);
    dragIndex.current = null;
    setDragOverIndex(null);

    // Persist
    startTransition(async () => {
      const result = await reorderCategories(reordered.map((c) => c.id));
      if (!result.success) toast.error("Erro ao salvar ordem.");
    });
  }

  function handleDragEnd() {
    dragIndex.current = null;
    setDragOverIndex(null);
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Categorias</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie as categorias dos produtos. Arraste para reordenar.
        </p>
      </div>

      {/* Formulário de criação */}
      <div className="flex gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nome da nova categoria"
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          disabled={isPending}
        />
        <Button onClick={handleCreate} disabled={isPending || !newName.trim()}>
          <Plus className="mr-1 h-4 w-4" />
          Adicionar
        </Button>
      </div>

      {/* Lista */}
      <div className="rounded-lg border bg-white dark:bg-gray-900">
        {categories.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            Nenhuma categoria cadastrada.
          </p>
        ) : (
          <ul className="divide-y">
            {categories.map((cat, index) => (
              <li
                key={cat.id}
                draggable={editingId !== cat.id}
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={(e) => handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                className={cn(
                  "flex items-center gap-2 px-4 py-3 transition-colors",
                  dragOverIndex === index && dragIndex.current !== index
                    ? "bg-primary/10 border-t-2 border-primary"
                    : "hover:bg-gray-50 dark:hover:bg-gray-800/50",
                  dragIndex.current === index && "opacity-40"
                )}
              >
                {/* Grip handle */}
                <GripVertical
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground/40",
                    editingId !== cat.id && "cursor-grab active:cursor-grabbing"
                  )}
                />

                {editingId === cat.id ? (
                  <>
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleUpdate(cat.id);
                        if (e.key === "Escape") handleCancelEdit();
                      }}
                      className="flex-1"
                      autoFocus
                      disabled={isPending}
                    />
                    <Button size="icon" variant="ghost" onClick={() => handleUpdate(cat.id)} disabled={isPending}>
                      <Check className="h-4 w-4 text-green-600" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={handleCancelEdit} disabled={isPending}>
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium">{cat.name}</span>
                    <Button size="icon" variant="ghost" onClick={() => handleStartEdit(cat)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeleteTarget(cat)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Excluir categoria"
        description={`Deseja excluir a categoria "${deleteTarget?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        isPending={isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

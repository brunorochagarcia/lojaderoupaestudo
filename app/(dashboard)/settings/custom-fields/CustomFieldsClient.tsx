"use client";

import { useState, useRef, useTransition } from "react";
import { CustomField, CustomFieldType } from "@prisma/client";
import {
  createCustomField,
  updateCustomField,
  deleteCustomField,
  reorderCustomFields,
} from "@/actions/customFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, GripVertical, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface CustomFieldsClientProps {
  initialFields: CustomField[];
}

const TYPE_LABELS: Record<CustomFieldType, string> = {
  TEXT: "Texto",
  NUMBER: "Número",
  BOOLEAN: "Sim/Não",
  SELECT: "Seleção",
};

interface NewFieldForm {
  label: string;
  type: CustomFieldType;
  isRequired: boolean;
  optionsText: string; // comma-separated options for SELECT
}

const emptyForm: NewFieldForm = {
  label: "",
  type: CustomFieldType.TEXT,
  isRequired: false,
  optionsText: "",
};

export function CustomFieldsClient({ initialFields }: CustomFieldsClientProps) {
  const [fields, setFields] = useState(initialFields);
  const [newForm, setNewForm] = useState<NewFieldForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<NewFieldForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<CustomField | null>(null);
  const [isPending, startTransition] = useTransition();

  // Drag state
  const dragIndex = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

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

    const reordered = [...fields];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(index, 0, moved);

    setFields(reordered);
    dragIndex.current = null;
    setDragOverIndex(null);

    startTransition(async () => {
      const result = await reorderCustomFields(reordered.map((f) => f.id));
      if (!result.success) toast.error("Erro ao salvar ordem.");
    });
  }

  function handleDragEnd() {
    dragIndex.current = null;
    setDragOverIndex(null);
  }

  function parseOptions(text: string) {
    return text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function handleCreate() {
    if (!newForm.label.trim()) return;
    startTransition(async () => {
      const result = await createCustomField({
        label: newForm.label,
        type: newForm.type,
        isRequired: newForm.isRequired,
        options: newForm.type === CustomFieldType.SELECT ? parseOptions(newForm.optionsText) : undefined,
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Campo criado!");
        setNewForm(emptyForm);
        window.location.reload();
      }
    });
  }

  function handleStartEdit(field: CustomField) {
    setEditingId(field.id);
    setEditForm({
      label: field.label,
      type: field.type,
      isRequired: field.isRequired,
      optionsText: Array.isArray(field.options) ? (field.options as string[]).join(", ") : "",
    });
  }

  function handleUpdate(id: string) {
    startTransition(async () => {
      const result = await updateCustomField(id, {
        label: editForm.label,
        type: editForm.type,
        isRequired: editForm.isRequired,
        options: editForm.type === CustomFieldType.SELECT ? parseOptions(editForm.optionsText) : undefined,
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Campo atualizado!");
        setEditingId(null);
        window.location.reload();
      }
    });
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteCustomField(deleteTarget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Campo excluído.");
        setFields((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      }
      setDeleteTarget(null);
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Campos Personalizados</h1>
        <p className="text-sm text-muted-foreground">
          Configure campos adicionais para os produtos.
        </p>
      </div>

      {/* Formulário de criação */}
      <div className="rounded-lg border bg-white p-4 dark:bg-gray-900 space-y-3">
        <h2 className="font-medium text-sm">Novo Campo</h2>
        <div className="grid grid-cols-2 gap-2">
          <Input
            placeholder="Label do campo *"
            value={newForm.label}
            onChange={(e) => setNewForm({ ...newForm, label: e.target.value })}
            disabled={isPending}
          />
          <Select
            value={newForm.type}
            onValueChange={(v) => setNewForm({ ...newForm, type: v as CustomFieldType })}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {newForm.type === CustomFieldType.SELECT && (
          <Input
            placeholder="Opções separadas por vírgula (ex: P, M, G)"
            value={newForm.optionsText}
            onChange={(e) => setNewForm({ ...newForm, optionsText: e.target.value })}
            disabled={isPending}
          />
        )}
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={newForm.isRequired}
              onChange={(e) => setNewForm({ ...newForm, isRequired: e.target.checked })}
              disabled={isPending}
            />
            Obrigatório
          </label>
          <Button
            onClick={handleCreate}
            disabled={isPending || !newForm.label.trim()}
            size="sm"
          >
            <Plus className="mr-1 h-3 w-3" />
            Adicionar
          </Button>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg border bg-white dark:bg-gray-900">
        {fields.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            Nenhum campo personalizado cadastrado.
          </p>
        ) : (
          <ul className="divide-y">
            {fields.map((field, index) => (
              <li
                key={field.id}
                draggable={editingId !== field.id}
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={(e) => handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                className={cn(
                  "px-4 py-3 transition-colors",
                  dragOverIndex === index && dragIndex.current !== index
                    ? "bg-primary/10 border-t-2 border-primary"
                    : "hover:bg-gray-50 dark:hover:bg-gray-800/50",
                  dragIndex.current === index && "opacity-40"
                )}
              >
                {editingId === field.id ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={editForm.label}
                        onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                        autoFocus
                        disabled={isPending}
                      />
                      <Select
                        value={editForm.type}
                        onValueChange={(v) => setEditForm({ ...editForm, type: v as CustomFieldType })}
                        disabled={isPending}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(TYPE_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {editForm.type === CustomFieldType.SELECT && (
                      <Input
                        placeholder="Opções separadas por vírgula"
                        value={editForm.optionsText}
                        onChange={(e) => setEditForm({ ...editForm, optionsText: e.target.value })}
                        disabled={isPending}
                      />
                    )}
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.isRequired}
                          onChange={(e) => setEditForm({ ...editForm, isRequired: e.target.checked })}
                          disabled={isPending}
                        />
                        Obrigatório
                      </label>
                      <Button size="sm" onClick={() => handleUpdate(field.id)} disabled={isPending}>
                        <Check className="mr-1 h-3 w-3" />
                        Salvar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingId(null)}
                        disabled={isPending}
                      >
                        <X className="mr-1 h-3 w-3" />
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-2">
                      <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/40 mt-0.5 cursor-grab active:cursor-grabbing" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{field.label}</span>
                          <Badge variant="secondary" className="text-xs">
                            {TYPE_LABELS[field.type]}
                          </Badge>
                          {field.isRequired && (
                            <Badge variant="outline" className="text-xs">
                              Obrigatório
                            </Badge>
                          )}
                        </div>
                        {field.type === CustomFieldType.SELECT && Array.isArray(field.options) && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Opções: {(field.options as string[]).join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => handleStartEdit(field)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeleteTarget(field)}
                        className="text-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Excluir campo personalizado"
        description={`Deseja excluir o campo "${deleteTarget?.label}"? Todos os valores preenchidos nos produtos serão removidos permanentemente.`}
        confirmLabel="Excluir"
        isPending={isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

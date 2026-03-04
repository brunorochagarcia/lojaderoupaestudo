"use client";

import { useState, useTransition } from "react";
import { Supplier } from "@prisma/client";
import { createSupplier, updateSupplier, deleteSupplier } from "@/actions/suppliers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Check, X } from "lucide-react";

interface SuppliersClientProps {
  initialSuppliers: Supplier[];
}

interface SupplierForm {
  name: string;
  contact: string;
  email: string;
  phone: string;
}

const emptyForm: SupplierForm = { name: "", contact: "", email: "", phone: "" };

export function SuppliersClient({ initialSuppliers }: SuppliersClientProps) {
  const [suppliers, setSuppliers] = useState(initialSuppliers);
  const [newForm, setNewForm] = useState<SupplierForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<SupplierForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [isPending, startTransition] = useTransition();

  function formToFormData(form: SupplierForm) {
    const fd = new FormData();
    fd.set("name", form.name);
    if (form.contact) fd.set("contact", form.contact);
    if (form.email) fd.set("email", form.email);
    if (form.phone) fd.set("phone", form.phone);
    return fd;
  }

  function handleCreate() {
    if (!newForm.name.trim()) return;
    startTransition(async () => {
      const result = await createSupplier(formToFormData(newForm));
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Fornecedor criado!");
        setNewForm(emptyForm);
        window.location.reload();
      }
    });
  }

  function handleStartEdit(supplier: Supplier) {
    setEditingId(supplier.id);
    setEditForm({
      name: supplier.name,
      contact: supplier.contact ?? "",
      email: supplier.email ?? "",
      phone: supplier.phone ?? "",
    });
  }

  function handleUpdate(id: string) {
    startTransition(async () => {
      const result = await updateSupplier(id, formToFormData(editForm));
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Fornecedor atualizado!");
        setEditingId(null);
        window.location.reload();
      }
    });
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteSupplier(deleteTarget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Fornecedor excluído.");
        setSuppliers((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      }
      setDeleteTarget(null);
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Fornecedores</h1>
        <p className="text-sm text-muted-foreground">Gerencie seus fornecedores.</p>
      </div>

      {/* Formulário de criação */}
      <div className="rounded-lg border bg-white p-4 dark:bg-gray-900 space-y-3">
        <h2 className="font-medium text-sm">Novo Fornecedor</h2>
        <div className="grid grid-cols-2 gap-2">
          <Input
            placeholder="Nome *"
            value={newForm.name}
            onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
            disabled={isPending}
          />
          <Input
            placeholder="Contato"
            value={newForm.contact}
            onChange={(e) => setNewForm({ ...newForm, contact: e.target.value })}
            disabled={isPending}
          />
          <Input
            type="email"
            placeholder="E-mail"
            value={newForm.email}
            onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
            disabled={isPending}
          />
          <Input
            placeholder="Telefone"
            value={newForm.phone}
            onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
            disabled={isPending}
          />
        </div>
        <Button onClick={handleCreate} disabled={isPending || !newForm.name.trim()}>
          <Plus className="mr-1 h-4 w-4" />
          Adicionar
        </Button>
      </div>

      {/* Lista */}
      <div className="rounded-lg border bg-white dark:bg-gray-900">
        {suppliers.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            Nenhum fornecedor cadastrado.
          </p>
        ) : (
          <ul className="divide-y">
            {suppliers.map((sup) => (
              <li key={sup.id} className="p-4">
                {editingId === sup.id ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Nome *"
                        disabled={isPending}
                        autoFocus
                      />
                      <Input
                        value={editForm.contact}
                        onChange={(e) => setEditForm({ ...editForm, contact: e.target.value })}
                        placeholder="Contato"
                        disabled={isPending}
                      />
                      <Input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        placeholder="E-mail"
                        disabled={isPending}
                      />
                      <Input
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        placeholder="Telefone"
                        disabled={isPending}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleUpdate(sup.id)} disabled={isPending}>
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
                    <div>
                      <p className="font-medium text-sm">{sup.name}</p>
                      {sup.contact && (
                        <p className="text-xs text-muted-foreground">{sup.contact}</p>
                      )}
                      <div className="flex gap-3 mt-1">
                        {sup.email && (
                          <span className="text-xs text-muted-foreground">{sup.email}</span>
                        )}
                        {sup.phone && (
                          <span className="text-xs text-muted-foreground">{sup.phone}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => handleStartEdit(sup)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeleteTarget(sup)}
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
        title="Excluir fornecedor"
        description={`Deseja excluir o fornecedor "${deleteTarget?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        isPending={isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const supplierSchema = z.object({
  name: z.string().min(1, "Nome obrigatório").max(100),
  contact: z.string().optional(),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
});

export async function getSuppliers() {
  return prisma.supplier.findMany({ orderBy: { name: "asc" } });
}

export async function createSupplier(formData: FormData) {
  const parsed = supplierSchema.safeParse({
    name: formData.get("name"),
    contact: formData.get("contact") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
  });

  if (!parsed.success) {
    return { error: Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Dados inválidos" };
  }

  await prisma.supplier.create({
    data: {
      name: parsed.data.name,
      contact: parsed.data.contact ?? null,
      email: parsed.data.email || null,
      phone: parsed.data.phone ?? null,
    },
  });

  revalidatePath("/settings/suppliers");
  return { success: true };
}

export async function updateSupplier(id: string, formData: FormData) {
  const parsed = supplierSchema.safeParse({
    name: formData.get("name"),
    contact: formData.get("contact") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
  });

  if (!parsed.success) {
    return { error: Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Dados inválidos" };
  }

  await prisma.supplier.update({
    where: { id },
    data: {
      name: parsed.data.name,
      contact: parsed.data.contact ?? null,
      email: parsed.data.email || null,
      phone: parsed.data.phone ?? null,
    },
  });

  revalidatePath("/settings/suppliers");
  return { success: true };
}

export async function deleteSupplier(id: string) {
  const count = await prisma.product.count({ where: { supplierId: id } });
  if (count > 0) {
    return {
      error: `Este fornecedor possui ${count} produto(s) vinculado(s) e não pode ser excluído. Remova ou atualize os produtos primeiro.`,
    };
  }

  await prisma.supplier.delete({ where: { id } });
  revalidatePath("/settings/suppliers");
  return { success: true };
}

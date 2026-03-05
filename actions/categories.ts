"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const categorySchema = z.object({
  name: z.string().min(1, "Nome obrigatório").max(100),
});

function toSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getCategories() {
  return prisma.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] });
}

export async function createCategory(formData: FormData) {
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors.name?.[0] ?? "Dados inválidos" };
  }

  const { name } = parsed.data;
  const slug = toSlug(name);

  try {
    const max = await prisma.category.aggregate({ _max: { order: true } });
    const nextOrder = (max._max.order ?? -1) + 1;
    await prisma.category.create({ data: { name, slug, order: nextOrder } });
  } catch {
    return { error: "Já existe uma categoria com esse nome." };
  }

  revalidatePath("/settings/categories");
  revalidatePath("/");
  return { success: true };
}

export async function updateCategory(id: string, formData: FormData) {
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors.name?.[0] ?? "Dados inválidos" };
  }

  const { name } = parsed.data;
  const slug = toSlug(name);

  try {
    await prisma.category.update({ where: { id }, data: { name, slug } });
  } catch {
    return { error: "Já existe uma categoria com esse nome." };
  }

  revalidatePath("/settings/categories");
  revalidatePath("/");
  return { success: true };
}

export async function reorderCategories(ids: string[]) {
  await Promise.all(
    ids.map((id, index) =>
      prisma.category.update({ where: { id }, data: { order: index } })
    )
  );
  revalidatePath("/settings/categories");
  revalidatePath("/");
  return { success: true };
}

export async function deleteCategory(id: string) {
  // Verificar produtos vinculados
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    return {
      error: `Esta categoria possui ${count} produto(s) vinculado(s) e não pode ser excluída. Remova ou reclassifique os produtos primeiro.`,
    };
  }

  await prisma.category.delete({ where: { id } });
  revalidatePath("/settings/categories");
  revalidatePath("/");
  return { success: true };
}

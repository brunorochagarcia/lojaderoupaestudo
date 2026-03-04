"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { CustomFieldType } from "@prisma/client";
import { z } from "zod";

const customFieldSchema = z.object({
  label: z.string().min(1, "Label obrigatório").max(100),
  type: z.nativeEnum(CustomFieldType),
  isRequired: z.boolean().optional().default(false),
  options: z.array(z.string()).optional(),
  order: z.number().optional().default(0),
});

export async function getCustomFields() {
  return prisma.customField.findMany({ orderBy: { order: "asc" } });
}

export async function createCustomField(data: {
  label: string;
  type: CustomFieldType;
  isRequired?: boolean;
  options?: string[];
}) {
  const parsed = customFieldSchema.safeParse(data);
  if (!parsed.success) {
    return { error: Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Dados inválidos" };
  }

  // Determinar o próximo valor de order
  const maxOrder = await prisma.customField.aggregate({ _max: { order: true } });
  const nextOrder = (maxOrder._max.order ?? 0) + 1;

  await prisma.customField.create({
    data: {
      label: parsed.data.label,
      type: parsed.data.type,
      isRequired: parsed.data.isRequired ?? false,
      options: parsed.data.type === CustomFieldType.SELECT ? (parsed.data.options ?? []) : undefined,
      order: nextOrder,
    },
  });

  revalidatePath("/settings/custom-fields");
  return { success: true };
}

export async function updateCustomField(
  id: string,
  data: {
    label: string;
    type: CustomFieldType;
    isRequired?: boolean;
    options?: string[];
  }
) {
  const parsed = customFieldSchema.safeParse(data);
  if (!parsed.success) {
    return { error: Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Dados inválidos" };
  }

  await prisma.customField.update({
    where: { id },
    data: {
      label: parsed.data.label,
      type: parsed.data.type,
      isRequired: parsed.data.isRequired ?? false,
      options: parsed.data.type === CustomFieldType.SELECT ? (parsed.data.options ?? []) : undefined,
    },
  });

  revalidatePath("/settings/custom-fields");
  return { success: true };
}

export async function deleteCustomField(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Os valores dos produtos serão removidos via cascade
    await prisma.customField.delete({ where: { id } });
    revalidatePath("/settings/custom-fields");
    return { success: true };
  } catch {
    return { success: false, error: "Falha ao excluir campo." };
  }
}

export async function reorderCustomFields(orderedIds: string[]) {
  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.customField.update({ where: { id }, data: { order: index } })
    )
  );

  revalidatePath("/settings/custom-fields");
  return { success: true };
}

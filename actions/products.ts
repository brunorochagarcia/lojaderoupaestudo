"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { deleteImage } from "@/lib/cloudinary";
import { Gender, MovementType } from "@prisma/client";
import { z } from "zod";
import { checkAndSendLowStockAlerts } from "@/lib/alertThrottle";

// ─── Validation Schema ────────────────────────────────────────────────────────

const variantSchema = z.object({
  id: z.string().optional(),
  size: z.string().min(1, "Tamanho obrigatório"),
  color: z.string().min(1, "Cor obrigatória"),
  quantity: z.number().int().min(0, "Quantidade deve ser >= 0"),
});

const imageSchema = z.object({
  id: z.string().optional(),
  url: z.string().min(1),
  publicId: z.string().min(1),
  isPrimary: z.boolean(),
  order: z.number(),
  isNew: z.boolean().optional(),
  isDeleted: z.boolean().optional(),
});

const productSchema = z.object({
  name: z.string().min(1, "Nome obrigatório"),
  description: z.string().min(1, "Descrição obrigatória"),
  price: z.number().positive("Preço deve ser positivo"),
  brand: z.string().min(1, "Marca obrigatória"),
  gender: z.nativeEnum(Gender),
  categoryId: z.string().min(1, "Categoria obrigatória"),
  supplierId: z.string().min(1, "Fornecedor obrigatório"),
  color: z.string().optional(),
  size: z.string().optional(),
  quantity: z.number().int().min(0).optional(),
  variants: z.array(variantSchema),
  images: z.array(imageSchema).min(1, "Pelo menos uma imagem é obrigatória"),
  customFields: z.record(z.string(), z.string()).optional(),
});

export type ProductFormData = z.infer<typeof productSchema>;

// ─── Queries ──────────────────────────────────────────────────────────────────

export async function getProducts(params?: {
  search?: string;
  categoryId?: string;
  supplierId?: string;
  gender?: Gender;
  badgeLevel?: "RED" | "YELLOW" | "GREEN";
  page?: number;
  pageSize?: number;
  orderBy?: "name" | "price" | "updatedAt";
  orderDir?: "asc" | "desc";
}) {
  const {
    search,
    categoryId,
    supplierId,
    gender,
    badgeLevel,
    page = 1,
    pageSize = 20,
    orderBy = "updatedAt",
    orderDir = "desc",
  } = params ?? {};

  const where = {
    AND: [
      search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { brand: { contains: search, mode: "insensitive" as const } },
              { category: { name: { contains: search, mode: "insensitive" as const } } },
              { supplier: { name: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {},
      categoryId ? { categoryId } : {},
      supplierId ? { supplierId } : {},
      gender ? { gender } : {},
    ],
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        supplier: true,
        images: { orderBy: [{ isPrimary: "desc" }, { order: "asc" }] },
        variants: true,
      },
      orderBy: { [orderBy]: orderDir },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  // Filter by badgeLevel after fetching (based on most critical variant)
  let filtered = products;
  if (badgeLevel) {
    filtered = products.filter((p) => {
      const level = getMostCriticalBadgeLevel(p.variants.map((v) => v.quantity));
      return level === badgeLevel;
    });
  }

  return { products: filtered, total };
}

function getMostCriticalBadgeLevel(quantities: number[]): "RED" | "YELLOW" | "GREEN" {
  if (quantities.some((q) => q <= 5)) return "RED";
  if (quantities.some((q) => q <= 19)) return "YELLOW";
  return "GREEN";
}

export async function getProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      supplier: true,
      images: { orderBy: [{ isPrimary: "desc" }, { order: "asc" }] },
      variants: true,
      customFieldValues: { include: { customField: true } },
    },
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export async function createProduct(data: ProductFormData, performedBy: string) {
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) {
    return { error: Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Dados inválidos" };
  }

  const { name, description, price, brand, gender, categoryId, supplierId, color, size, quantity, variants, images, customFields } =
    parsed.data;

  // Verificar unicidade de variantes (size + color)
  const variantKeys = variants.map((v) => `${v.size}__${v.color}`);
  const hasDuplicates = new Set(variantKeys).size !== variantKeys.length;
  if (hasDuplicates) {
    return { error: "Existem variantes com a mesma combinação de tamanho e cor." };
  }

  const activeImages = images.filter((i) => !i.isDeleted);

  const hasVariants = variants.length > 0;

  const product = await prisma.product.create({
    data: {
      name,
      description,
      price,
      brand,
      gender,
      categoryId,
      supplierId,
      // When variants are present, direct fields are meaningless — always null/0
      color: hasVariants ? null : (color ?? null),
      size: hasVariants ? null : (size ?? null),
      quantity: hasVariants ? 0 : (quantity ?? 0),
      images: {
        create: activeImages.map((img) => ({
          url: img.url,
          publicId: img.publicId,
          isPrimary: img.isPrimary,
          order: img.order,
        })),
      },
      variants: {
        create: variants.map((v) => ({
          size: v.size,
          color: v.color,
          quantity: v.quantity,
        })),
      },
      customFieldValues: customFields
        ? {
            create: Object.entries(customFields)
              .filter(([, value]) => value !== "")
              .map(([customFieldId, value]) => ({ customFieldId, value })),
          }
        : undefined,
    },
    include: { variants: true },
  });

  // Registrar StockMovement (tipo IN) por variante
  await prisma.stockMovement.createMany({
    data: product.variants.map((variant) => ({
      productId: product.id,
      variantId: variant.id,
      type: MovementType.IN,
      quantityBefore: 0,
      quantityAfter: variant.quantity,
      delta: variant.quantity,
      reason: "Cadastro inicial do produto",
      performedBy,
    })),
  });

  // Verificar alertas de estoque baixo
  await checkAndSendLowStockAlerts(product.variants, product.id, name);

  revalidatePath("/");
  return { success: true, productId: product.id };
}

export async function updateProduct(id: string, data: ProductFormData, performedBy: string) {
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) {
    return { error: Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Dados inválidos" };
  }

  const { name, description, price, brand, gender, categoryId, supplierId, color, size, quantity, variants, images, customFields } =
    parsed.data;

  // Verificar unicidade de variantes
  const incomingVariants = variants.filter((v) => !("isDeleted" in v && (v as { isDeleted?: boolean }).isDeleted));
  const variantKeys = incomingVariants.map((v) => `${v.size}__${v.color}`);
  const hasDuplicates = new Set(variantKeys).size !== variantKeys.length;
  if (hasDuplicates) {
    return { error: "Existem variantes com a mesma combinação de tamanho e cor." };
  }

  // Buscar variantes existentes para comparação
  const existingVariants = await prisma.productVariant.findMany({ where: { productId: id } });
  const existingMap = new Map(existingVariants.map((v) => [v.id, v]));

  const activeImages = images.filter((i) => !i.isDeleted);
  const deletedImages = images.filter((i) => i.isDeleted && i.id);

  // Processar imagens deletadas no Cloudinary
  for (const img of deletedImages) {
    await deleteImage(img.publicId);
    if (img.id) {
      await prisma.productImage.delete({ where: { id: img.id } });
    }
  }

  // Separar variantes: existentes, novas, removidas
  const keptVariantIds = new Set(variants.filter((v) => v.id).map((v) => v.id!));
  const removedVariants = existingVariants.filter((v) => !keptVariantIds.has(v.id));

  // Registrar movimentos de saída para variantes removidas
  const outMovements = removedVariants.map((v) => ({
    productId: id,
    variantId: v.id,
    type: MovementType.OUT,
    quantityBefore: v.quantity,
    quantityAfter: 0,
    delta: -v.quantity,
    reason: "Variante removida",
    performedBy,
  }));

  if (outMovements.length > 0) {
    await prisma.stockMovement.createMany({ data: outMovements });
  }

  const hasVariants = incomingVariants.length > 0;

  // Atualizar produto
  await prisma.product.update({
    where: { id },
    data: {
      name,
      description,
      price,
      brand,
      gender,
      categoryId,
      supplierId,
      // When variants are present, direct fields are meaningless — always null/0
      color: hasVariants ? null : (color ?? null),
      size: hasVariants ? null : (size ?? null),
      quantity: hasVariants ? 0 : (quantity ?? 0),
    },
  });

  // Processar variantes
  const adjustmentMovements: {
    productId: string;
    variantId: string;
    type: MovementType;
    quantityBefore: number;
    quantityAfter: number;
    delta: number;
    reason: string;
    performedBy: string;
  }[] = [];

  for (const variant of variants) {
    if (variant.id && existingMap.has(variant.id)) {
      // Atualizar variante existente
      const existing = existingMap.get(variant.id)!;
      await prisma.productVariant.update({
        where: { id: variant.id },
        data: { size: variant.size, color: variant.color, quantity: variant.quantity },
      });

      // Registrar ajuste se quantity mudou
      if (existing.quantity !== variant.quantity) {
        adjustmentMovements.push({
          productId: id,
          variantId: variant.id,
          type: MovementType.ADJUSTMENT,
          quantityBefore: existing.quantity,
          quantityAfter: variant.quantity,
          delta: variant.quantity - existing.quantity,
          reason: "Edição do produto",
          performedBy,
        });
      }
    } else {
      // Nova variante
      const newVariant = await prisma.productVariant.create({
        data: { productId: id, size: variant.size, color: variant.color, quantity: variant.quantity },
      });

      adjustmentMovements.push({
        productId: id,
        variantId: newVariant.id,
        type: MovementType.IN,
        quantityBefore: 0,
        quantityAfter: variant.quantity,
        delta: variant.quantity,
        reason: "Nova variante adicionada",
        performedBy,
      });
    }
  }

  // Remover variantes deletadas
  for (const v of removedVariants) {
    await prisma.productVariant.delete({ where: { id: v.id } });
  }

  // Salvar movimentos de ajuste
  if (adjustmentMovements.length > 0) {
    await prisma.stockMovement.createMany({ data: adjustmentMovements });
  }

  // Atualizar imagens
  for (const img of activeImages) {
    if (img.id) {
      await prisma.productImage.update({
        where: { id: img.id },
        data: { isPrimary: img.isPrimary, order: img.order },
      });
    } else {
      await prisma.productImage.create({
        data: { productId: id, url: img.url, publicId: img.publicId, isPrimary: img.isPrimary, order: img.order },
      });
    }
  }

  // Atualizar campos personalizados
  if (customFields) {
    await prisma.customFieldValue.deleteMany({ where: { productId: id } });
    const customEntries = Object.entries(customFields).filter(([, v]) => v !== "");
    if (customEntries.length > 0) {
      await prisma.customFieldValue.createMany({
        data: customEntries.map(([customFieldId, value]) => ({ productId: id, customFieldId, value })),
      });
    }
  }

  // Verificar alertas por variante
  const updatedVariants = await prisma.productVariant.findMany({ where: { productId: id } });
  await checkAndSendLowStockAlerts(updatedVariants, id, name);

  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  return { success: true };
}

export async function deleteProduct(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Deletar imagens do Cloudinary
    const images = await prisma.productImage.findMany({ where: { productId: id } });
    await Promise.all(images.map((img) => deleteImage(img.publicId)));

    await prisma.product.delete({ where: { id } });

    revalidatePath("/");
    return { success: true };
  } catch {
    return { success: false, error: "Falha ao excluir produto." };
  }
}

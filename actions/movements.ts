"use server";

import { prisma } from "@/lib/prisma";
import { MovementType } from "@prisma/client";

export async function getMovements(params?: {
  productId?: string;
  variantId?: string;
  type?: MovementType;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  pageSize?: number;
}) {
  const {
    productId,
    variantId,
    type,
    startDate,
    endDate,
    page = 1,
    pageSize = 30,
  } = params ?? {};

  const where = {
    AND: [
      productId ? { productId } : {},
      variantId ? { variantId } : {},
      type ? { type } : {},
      startDate ? { createdAt: { gte: startDate } } : {},
      endDate ? { createdAt: { lte: endDate } } : {},
    ],
  };

  const [movements, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      include: {
        product: { select: { name: true } },
        variant: { select: { size: true, color: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return { movements, total };
}

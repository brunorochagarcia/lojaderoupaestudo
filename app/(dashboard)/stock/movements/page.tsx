import { prisma } from "@/lib/prisma";
import { MovementType } from "@prisma/client";
import { MovementsClient } from "./MovementsClient";

interface MovementsPageProps {
  searchParams: Promise<{
    productId?: string;
    variantId?: string;
    type?: string;
    startDate?: string;
    endDate?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 30;

export default async function MovementsPage({ searchParams }: MovementsPageProps) {
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const productId = params.productId;
  const variantId = params.variantId;
  const type = params.type as MovementType | undefined;
  const startDate = params.startDate ? new Date(params.startDate) : undefined;
  const endDate = params.endDate ? new Date(`${params.endDate}T23:59:59`) : undefined;

  const where = {
    AND: [
      productId ? { productId } : {},
      variantId ? { variantId } : {},
      type ? { type } : {},
      startDate ? { createdAt: { gte: startDate } } : {},
      endDate ? { createdAt: { lte: endDate } } : {},
    ],
  };

  const [movements, total, products] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      include: {
        product: { select: { id: true, name: true } },
        variant: { select: { id: true, size: true, color: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.stockMovement.count({ where }),
    prisma.product.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <MovementsClient
      movements={movements}
      products={products}
      total={total}
      page={page}
      pageSize={PAGE_SIZE}
      filters={{
        productId: productId ?? "",
        variantId: variantId ?? "",
        type: type ?? "",
        startDate: params.startDate ?? "",
        endDate: params.endDate ?? "",
      }}
    />
  );
}

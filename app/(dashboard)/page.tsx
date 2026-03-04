import { prisma } from "@/lib/prisma";
import { Gender } from "@prisma/client";
import { StockPageClient } from "./StockPageClient";

interface StockPageProps {
  searchParams: Promise<{
    search?: string;
    categoryId?: string;
    supplierId?: string;
    gender?: string;
    badge?: string;
    page?: string;
    orderBy?: string;
    orderDir?: string;
  }>;
}

const PAGE_SIZE = 20;

export default async function StockPage({ searchParams }: StockPageProps) {
  const params = await searchParams;

  const page = Number(params.page ?? 1);
  const search = params.search ?? "";
  const categoryId = params.categoryId ?? "";
  const supplierId = params.supplierId ?? "";
  const gender = params.gender as Gender | "";
  const badge = params.badge as "RED" | "YELLOW" | "GREEN" | "";
  const orderBy = (params.orderBy ?? "updatedAt") as "name" | "price" | "updatedAt";
  const orderDir = (params.orderDir ?? "desc") as "asc" | "desc";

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

  const [allProducts, categories, suppliers] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        supplier: true,
        images: { where: { isPrimary: true }, take: 1 },
        variants: { select: { quantity: true } },
      },
      orderBy: { [orderBy]: orderDir },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
  ]);

  // Filter by badge level (based on most critical variant)
  const filtered = badge
    ? allProducts.filter((p) => {
        const quantities = p.variants.map((v) => v.quantity);
        if (quantities.length === 0) return badge === "GREEN";
        if (badge === "RED") return quantities.some((q) => q <= 5);
        if (badge === "YELLOW")
          return !quantities.some((q) => q <= 5) && quantities.some((q) => q <= 19);
        return quantities.every((q) => q > 19);
      })
    : allProducts;
console.log("allProducts", allProducts);


  const total = filtered.length;
  const paginatedProducts = filtered
    .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    .map((p) => ({ ...p, price: Number(p.price) }));

  return (
    <StockPageClient
      products={paginatedProducts}
      categories={categories}
      suppliers={suppliers}
      total={total}
      page={page}
      pageSize={PAGE_SIZE}
      filters={{ search, categoryId, supplierId, gender, badge, orderBy, orderDir }}
    />
  );
}

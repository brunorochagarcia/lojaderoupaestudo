import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/products/ProductForm";

export default async function NewProductPage() {
  const session = await auth();
  const [categories, suppliers, customFields] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.customField.findMany({ orderBy: { order: "asc" } }),
  ]);

  return (
    <ProductForm
      categories={categories}
      suppliers={suppliers}
      customFields={customFields}
      userName={session?.user?.name ?? "Admin"}
    />
  );
}

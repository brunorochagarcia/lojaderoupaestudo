import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/products/ProductForm";
import { UploadedImage } from "@/components/products/ImageUploader";
import { Variant } from "@/components/products/VariantManager";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const session = await auth();

  const [product, categories, suppliers, customFields] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { order: "asc" }] },
        variants: true,
        customFieldValues: true,
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.customField.findMany({ orderBy: { order: "asc" } }),
  ]);

  if (!product) notFound();

  const images: UploadedImage[] = product.images.map((img) => ({
    id: img.id,
    url: img.url,
    publicId: img.publicId,
    isPrimary: img.isPrimary,
    order: img.order,
  }));

  const variants: Variant[] = product.variants.map((v) => ({
    id: v.id,
    size: v.size,
    color: v.color,
    quantity: v.quantity,
  }));

  const customFieldValues: Record<string, string> = {};
  for (const cfv of product.customFieldValues) {
    customFieldValues[cfv.customFieldId] = cfv.value;
  }

  return (
    <ProductForm
      categories={categories}
      suppliers={suppliers}
      customFields={customFields}
      userName={session?.user?.name ?? "Admin"}
      product={{
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        brand: product.brand,
        gender: product.gender,
        categoryId: product.categoryId,
        supplierId: product.supplierId,
        color: product.color,
        size: product.size,
        quantity: product.quantity,
        images,
        variants,
        customFieldValues,
      }}
    />
  );
}

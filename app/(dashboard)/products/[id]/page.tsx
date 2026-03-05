import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { StockBadge } from "@/components/stock/StockBadge";
import { ProductDeleteButton } from "./ProductDeleteButton";
import { MovementTimeline } from "@/components/stock/MovementTimeline";
import { ArrowLeft, Pencil } from "lucide-react";
import { CustomFieldType } from "@prisma/client";

const GENDER_LABELS: Record<string, string> = {
  MALE: "Masculino",
  FEMALE: "Feminino",
  UNISEX: "Unissex",
  KIDS: "Infantil",
};

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ variantId?: string }>;
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductDetailPageProps) {
  const { id } = await params;
  const { variantId: selectedVariantId } = await searchParams;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      supplier: true,
      images: { orderBy: [{ isPrimary: "desc" }, { order: "asc" }] },
      variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
      customFieldValues: {
        include: { customField: { select: { label: true, type: true } } },
        orderBy: { customField: { order: "asc" } },
      },
    },
  });

  if (!product) notFound();

  const primaryImage = product.images.find((i) => i.isPrimary) ?? product.images[0];
  const otherImages = product.images.filter((i) => !i.isPrimary);

  // Load movements for selected variant
  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId)
    ?? product.variants[0];

  const movements = selectedVariant
    ? await prisma.stockMovement.findMany({
        where: { variantId: selectedVariant.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      })
    : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{product.name}</h1>
            <p className="text-sm text-muted-foreground">{product.brand}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={`/products/${id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </Link>
          </Button>
          <ProductDeleteButton productId={id} productName={product.name} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Galeria de Imagens */}
        <div className="space-y-2">
          {primaryImage ? (
            <div className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
              <Image
                src={primaryImage.url}
                alt={product.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
            </div>
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-lg bg-gray-100 text-muted-foreground">
              Sem imagem
            </div>
          )}

          {otherImages.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {otherImages.map((img) => (
                <div
                  key={img.id}
                  className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-gray-100"
                >
                  <Image
                    src={img.url}
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Informações do Produto */}
        <div className="space-y-4">
          <div className="rounded-lg border bg-white p-4 dark:bg-gray-900 space-y-3">
            <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
              Informações
            </h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Categoria</dt>
              <dd className="font-medium">{product.category.name}</dd>
              <dt className="text-muted-foreground">Fornecedor</dt>
              <dd className="font-medium">{product.supplier.name}</dd>
              <dt className="text-muted-foreground">Gênero</dt>
              <dd className="font-medium">{GENDER_LABELS[product.gender]}</dd>
              <dt className="text-muted-foreground">Preço</dt>
              <dd className="font-medium">
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(Number(product.price))}
              </dd>
              {product.variants.length === 0 && product.color && (
                <>
                  <dt className="text-muted-foreground">Cor</dt>
                  <dd className="font-medium">{product.color}</dd>
                </>
              )}
              {product.variants.length === 0 && product.size && (
                <>
                  <dt className="text-muted-foreground">Tamanho</dt>
                  <dd className="font-medium">{product.size}</dd>
                </>
              )}
              {product.variants.length === 0 && product.quantity != null && (
                <>
                  <dt className="text-muted-foreground">Quantidade</dt>
                  <dd className="font-medium">{product.quantity}</dd>
                </>
              )}
            </dl>

            {product.description && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">
                  Descrição
                </p>
                <p className="text-sm">{product.description}</p>
              </div>
            )}
          </div>

          {/* Campos Personalizados */}
          {product.customFieldValues.length > 0 && (
            <div className="rounded-lg border bg-white p-4 dark:bg-gray-900 space-y-3">
              <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                Campos Personalizados
              </h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {product.customFieldValues.map((cfv) => (
                  <>
                    <dt key={`dt-${cfv.id}`} className="text-muted-foreground">
                      {cfv.customField.label}
                    </dt>
                    <dd key={`dd-${cfv.id}`} className="font-medium">
                      {cfv.customField.type === CustomFieldType.BOOLEAN
                        ? cfv.value === "true"
                          ? "Sim"
                          : "Não"
                        : cfv.value}
                    </dd>
                  </>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Tabela de Variantes */}
      <div className="rounded-lg border bg-white dark:bg-gray-900">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Variantes de Estoque</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cada linha representa uma combinação única com quantidade independente.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 dark:bg-gray-800">
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Tamanho</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Cor</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Quantidade</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((variant) => (
                <tr
                  key={variant.id}
                  className="border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <td className="px-4 py-2 font-medium">{variant.size}</td>
                  <td className="px-4 py-2">{variant.color}</td>
                  <td className="px-4 py-2">{variant.quantity}</td>
                  <td className="px-4 py-2">
                    <StockBadge quantity={variant.quantity} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Histórico de Movimentações por Variante */}
      {product.variants.length > 0 && (
        <div className="rounded-lg border bg-white dark:bg-gray-900">
          <div className="p-4 border-b flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Histórico de Movimentações</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Selecione uma variante para ver seu histórico individual.
              </p>
            </div>
            {/* Variant selector */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Variante:</span>
              <div className="flex flex-wrap gap-1">
                {product.variants.map((v) => (
                  <Link
                    key={v.id}
                    href={`/products/${id}?variantId=${v.id}`}
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                      selectedVariant?.id === v.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background hover:bg-accent"
                    }`}
                  >
                    {v.size} / {v.color}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {selectedVariant && (
            <MovementTimeline
              movements={movements}
              variantLabel={`${selectedVariant.size} / ${selectedVariant.color}`}
            />
          )}
        </div>
      )}
    </div>
  );
}

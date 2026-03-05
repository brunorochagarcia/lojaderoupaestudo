"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Category, Supplier, CustomField, CustomFieldType, Gender } from "@prisma/client";
import { createProduct, updateProduct, ProductFormData } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUploader, UploadedImage } from "@/components/products/ImageUploader";
import { VariantManager, Variant } from "@/components/products/VariantManager";
import { NumericFormat } from "react-number-format";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

const GENDER_LABELS: Record<Gender, string> = {
  MALE: "Masculino",
  FEMALE: "Feminino",
  UNISEX: "Unissex",
  KIDS: "Infantil",
};

const formSchema = z.object({
  name: z.string().min(1, "Nome obrigatório"),
  description: z.string().min(1, "Descrição obrigatória"),
  price: z.string().min(1, "Preço obrigatório"),
  brand: z.string().min(1, "Marca obrigatória"),
  gender: z.nativeEnum(Gender),
  categoryId: z.string().min(1, "Categoria obrigatória"),
  supplierId: z.string().min(1, "Fornecedor obrigatório"),
  color: z.string().optional(),
  size: z.string().optional(),
  quantity: z.string().optional(),
});

type FormSchema = z.infer<typeof formSchema>;

interface ProductFormProps {
  categories: Category[];
  suppliers: Supplier[];
  customFields: CustomField[];
  userName: string;
  // For edit mode
  product?: {
    id: string;
    name: string;
    description: string;
    price: number | string;
    brand: string;
    gender: Gender;
    categoryId: string;
    supplierId: string;
    color?: string | null;
    size?: string | null;
    quantity?: number | null;
    images: UploadedImage[];
    variants: Variant[];
    customFieldValues?: Record<string, string>;
  };
}

export function ProductForm({
  categories,
  suppliers,
  customFields,
  userName,
  product,
}: ProductFormProps) {
  const router = useRouter();
  const isEditing = !!product;

  const [images, setImages] = useState<UploadedImage[]>(product?.images ?? []);
  const [variants, setVariants] = useState<Variant[]>(product?.variants ?? []);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>(
    product?.customFieldValues ?? {}
  );
  const [isPending, startTransition] = useTransition();

  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      price: product?.price ? String(product.price) : "",
      brand: product?.brand ?? "",
      gender: product?.gender ?? Gender.UNISEX,
      categoryId: product?.categoryId ?? "",
      supplierId: product?.supplierId ?? "",
      color: product?.color ?? "",
      size: product?.size ?? "",
      quantity: product?.quantity != null ? String(product.quantity) : "",
    },
  });

  function onSubmit(data: FormSchema) {
    // Validate images
    if (images.filter((i) => !i.isDeleted).length === 0) {
      toast.error("Adicione pelo menos uma imagem.");
      return;
    }

    // Check duplicate variants (only when variants exist)
    if (variants.length > 0) {
      const keys = variants.map((v) => `${v.size}__${v.color}`);
      if (new Set(keys).size !== keys.length) {
        toast.error("Existem variantes com a mesma combinação de tamanho e cor.");
        return;
      }
    }

    const hasVariants = variants.length > 0;

    const productData: ProductFormData = {
      name: data.name,
      description: data.description,
      price: parseFloat(data.price),
      brand: data.brand,
      gender: data.gender,
      categoryId: data.categoryId,
      supplierId: data.supplierId,
      // When variants exist, direct color/size/quantity are irrelevant and must be cleared
      color: hasVariants ? undefined : (data.color || undefined),
      size: hasVariants ? undefined : (data.size || undefined),
      quantity: hasVariants ? undefined : (data.quantity ? parseInt(data.quantity) : undefined),
      variants,
      images,
      customFields: customFieldValues,
    };

    startTransition(async () => {
      let result;
      if (isEditing) {
        result = await updateProduct(product.id, productData, userName);
      } else {
        result = await createProduct(productData, userName);
      }

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(isEditing ? "Produto atualizado!" : "Produto criado!");
        if (!isEditing && "productId" in result && result.productId) {
          router.push(`/products/${result.productId}`);
        } else {
          router.push("/");
        }
      }
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEditing ? "Editar Produto" : "Novo Produto"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEditing ? "Atualize as informações do produto." : "Preencha os dados do novo produto."}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Dados Básicos */}
          <section className="rounded-lg border bg-white p-5 dark:bg-gray-900 space-y-4">
            <h2 className="font-semibold">Dados Básicos</h2>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Nome *</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome do produto" {...field} disabled={isPending} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Marca *</FormLabel>
                    <FormControl>
                      <Input placeholder="Marca" {...field} disabled={isPending} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço (R$) *</FormLabel>
                    <FormControl>
                      <NumericFormat
                        customInput={Input}
                        prefix="R$ "
                        thousandSeparator="."
                        decimalSeparator=","
                        decimalScale={2}
                        fixedDecimalScale
                        placeholder="R$ 0,00"
                        value={field.value}
                        onValueChange={(values) => field.onChange(values.value)}
                        disabled={isPending}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gênero *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isPending}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(GENDER_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoria *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isPending}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="supplierId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fornecedor *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isPending}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {suppliers.map((sup) => (
                          <SelectItem key={sup.id} value={sup.id}>
                            {sup.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Descrição *</FormLabel>
                    <FormControl>
                      <textarea
                        className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[80px] resize-y"
                        placeholder="Descrição do produto"
                        {...field}
                        disabled={isPending}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {variants.length === 0 && (
                <>
                  <FormField
                    control={form.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cor</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: Preto, Azul…" {...field} disabled={isPending} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="size"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tamanho</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: M, GG, 42…" {...field} disabled={isPending} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantidade</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" placeholder="0" {...field} disabled={isPending} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}
            </div>
          </section>

          {/* Imagens */}
          <section className="rounded-lg border bg-white p-5 dark:bg-gray-900 space-y-3">
            <h2 className="font-semibold">Imagens *</h2>
            <ImageUploader images={images} onChange={setImages} disabled={isPending} />
          </section>

          {/* Variantes */}
          <section className="rounded-lg border bg-white p-5 dark:bg-gray-900 space-y-3">
            <h2 className="font-semibold">Variantes <span className="text-muted-foreground font-normal text-sm">(opcional)</span></h2>
            <p className="text-xs text-muted-foreground">
              Use quando o produto tiver múltiplas combinações de tamanho + cor, cada uma com quantidade independente.
            </p>
            <VariantManager variants={variants} onChange={setVariants} disabled={isPending} />
          </section>

          {/* Campos Personalizados */}
          {customFields.length > 0 && (
            <section className="rounded-lg border bg-white p-5 dark:bg-gray-900 space-y-4">
              <h2 className="font-semibold">Campos Personalizados</h2>
              <div className="grid grid-cols-2 gap-4">
                {customFields.map((field) => (
                  <div key={field.id} className="space-y-1">
                    <label className="text-sm font-medium">
                      {field.label}
                      {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                    </label>

                    {field.type === CustomFieldType.BOOLEAN ? (
                      <Select
                        value={customFieldValues[field.id] ?? ""}
                        onValueChange={(v) =>
                          setCustomFieldValues((prev) => ({ ...prev, [field.id]: v }))
                        }
                        disabled={isPending}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="true">Sim</SelectItem>
                          <SelectItem value="false">Não</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : field.type === CustomFieldType.SELECT ? (
                      <Select
                        value={customFieldValues[field.id] ?? ""}
                        onValueChange={(v) =>
                          setCustomFieldValues((prev) => ({ ...prev, [field.id]: v }))
                        }
                        disabled={isPending}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {(field.options as string[])?.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        type={field.type === CustomFieldType.NUMBER ? "number" : "text"}
                        value={customFieldValues[field.id] ?? ""}
                        onChange={(e) =>
                          setCustomFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        disabled={isPending}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? isEditing
                  ? "Salvando..."
                  : "Criando..."
                : isEditing
                ? "Salvar Alterações"
                : "Criar Produto"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

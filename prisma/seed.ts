import "dotenv/config";
import { PrismaClient, Gender, MovementType, CustomFieldType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // ─── Limpar dados existentes ───────────────────────────────────────────────
  await prisma.stockMovement.deleteMany();
  await prisma.customFieldValue.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customField.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // ─── Usuário Admin ─────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: {
      email: "admin@lojaderoupas.com",
      passwordHash,
      name: "Administrador",
    },
  });
  console.log("✅ Admin criado:", admin.email);

  // ─── Categorias ───────────────────────────────────────────────────────────
  const [camisetas, calcas, vestidos, acessorios] = await Promise.all([
    prisma.category.create({ data: { name: "Camisetas", slug: "camisetas" } }),
    prisma.category.create({ data: { name: "Calças", slug: "calcas" } }),
    prisma.category.create({ data: { name: "Vestidos", slug: "vestidos" } }),
    prisma.category.create({ data: { name: "Acessórios", slug: "acessorios" } }),
  ]);
  console.log("✅ 4 categorias criadas");

  // ─── Fornecedores ─────────────────────────────────────────────────────────
  const [fornecedorA, fornecedorB] = await Promise.all([
    prisma.supplier.create({
      data: {
        name: "Têxtil Sul Ltda",
        contact: "João Silva",
        email: "joao@textilsul.com",
        phone: "(51) 99999-0001",
      },
    }),
    prisma.supplier.create({
      data: {
        name: "Moda & Cia",
        contact: "Maria Oliveira",
        email: "maria@modaecia.com",
        phone: "(11) 98888-0002",
      },
    }),
  ]);
  console.log("✅ 2 fornecedores criados");

  // ─── Campos Personalizados ────────────────────────────────────────────────
  const [campoMaterial, campoImportado, campoOrigem] = await Promise.all([
    prisma.customField.create({
      data: {
        label: "Material",
        type: CustomFieldType.SELECT,
        options: ["Algodão", "Poliéster", "Viscose", "Linho", "Denim"],
        isRequired: false,
        order: 1,
      },
    }),
    prisma.customField.create({
      data: {
        label: "Importado",
        type: CustomFieldType.BOOLEAN,
        isRequired: false,
        order: 2,
      },
    }),
    prisma.customField.create({
      data: {
        label: "País de Origem",
        type: CustomFieldType.TEXT,
        isRequired: false,
        order: 3,
      },
    }),
  ]);
  console.log("✅ 3 campos personalizados criados");

  // ─── Produtos ─────────────────────────────────────────────────────────────
  // Produto 1 — Camiseta Básica (cobre todas as faixas de badge)
  const camiseta = await prisma.product.create({
    data: {
      name: "Camiseta Básica Premium",
      description: "Camiseta de algodão 100% de alta qualidade, ideal para o dia a dia.",
      price: 59.9,
      brand: "BasicWear",
      gender: Gender.UNISEX,
      categoryId: camisetas.id,
      supplierId: fornecedorA.id,
      variants: {
        create: [
          // 🟢 verde (qty > 20)
          { size: "P", color: "Branco", quantity: 30 },
          // 🟡 amarelo (qty 6–19)
          { size: "M", color: "Preto", quantity: 12 },
          // 🔴 vermelho (qty ≤ 5)
          { size: "G", color: "Azul Marinho", quantity: 3 },
          { size: "GG", color: "Cinza", quantity: 25 },
          { size: "P", color: "Vermelho", quantity: 8 },
        ],
      },
      customFieldValues: {
        create: [
          { customFieldId: campoMaterial.id, value: "Algodão" },
          { customFieldId: campoImportado.id, value: "false" },
          { customFieldId: campoOrigem.id, value: "Brasil" },
        ],
      },
    },
    include: { variants: true },
  });

  // Produto 2 — Calça Jeans
  const calca = await prisma.product.create({
    data: {
      name: "Calça Jeans Slim",
      description: "Calça jeans de corte slim, com ótimo caimento e conforto.",
      price: 149.9,
      brand: "DenimPro",
      gender: Gender.MALE,
      categoryId: calcas.id,
      supplierId: fornecedorB.id,
      variants: {
        create: [
          { size: "38", color: "Azul Claro", quantity: 15 },
          { size: "40", color: "Azul Claro", quantity: 4 }, // 🔴
          { size: "42", color: "Preto", quantity: 22 },     // 🟢
          { size: "44", color: "Preto", quantity: 9 },       // 🟡
        ],
      },
      customFieldValues: {
        create: [
          { customFieldId: campoMaterial.id, value: "Denim" },
          { customFieldId: campoImportado.id, value: "false" },
        ],
      },
    },
    include: { variants: true },
  });

  // Produto 3 — Vestido Floral
  const vestido = await prisma.product.create({
    data: {
      name: "Vestido Floral Midi",
      description: "Vestido midi com estampa floral, perfeito para ocasiões casuais e festas.",
      price: 189.9,
      brand: "FashionFem",
      gender: Gender.FEMALE,
      categoryId: vestidos.id,
      supplierId: fornecedorA.id,
      variants: {
        create: [
          { size: "PP", color: "Rosa", quantity: 5 },        // 🔴
          { size: "P", color: "Rosa", quantity: 18 },         // 🟡
          { size: "M", color: "Azul", quantity: 35 },         // 🟢
          { size: "G", color: "Branco", quantity: 2 },        // 🔴
        ],
      },
      customFieldValues: {
        create: [
          { customFieldId: campoMaterial.id, value: "Viscose" },
          { customFieldId: campoImportado.id, value: "true" },
          { customFieldId: campoOrigem.id, value: "Itália" },
        ],
      },
    },
    include: { variants: true },
  });

  // Produto 4 — Boné
  const bone = await prisma.product.create({
    data: {
      name: "Boné Snapback",
      description: "Boné ajustável com fechamento snapback, ideal para looks urbanos.",
      price: 79.9,
      brand: "UrbanCap",
      gender: Gender.UNISEX,
      categoryId: acessorios.id,
      supplierId: fornecedorB.id,
      variants: {
        create: [
          { size: "Único", color: "Preto", quantity: 50 },   // 🟢
          { size: "Único", color: "Branco", quantity: 11 },  // 🟡
          { size: "Único", color: "Verde", quantity: 1 },    // 🔴
        ],
      },
    },
    include: { variants: true },
  });

  // Produto 5 — Camiseta Polo
  const polo = await prisma.product.create({
    data: {
      name: "Camiseta Polo Executive",
      description: "Camiseta polo de malha piquet, ideal para ambientes formais e casuais.",
      price: 129.9,
      brand: "PremiumLine",
      gender: Gender.MALE,
      categoryId: camisetas.id,
      supplierId: fornecedorA.id,
      variants: {
        create: [
          { size: "P", color: "Azul", quantity: 20 },         // 🟡 (borda)
          { size: "M", color: "Azul", quantity: 45 },         // 🟢
          { size: "G", color: "Vinho", quantity: 7 },          // 🟡
          { size: "GG", color: "Vinho", quantity: 3 },        // 🔴
        ],
      },
      customFieldValues: {
        create: [
          { customFieldId: campoMaterial.id, value: "Algodão" },
          { customFieldId: campoImportado.id, value: "false" },
          { customFieldId: campoOrigem.id, value: "Brasil" },
        ],
      },
    },
    include: { variants: true },
  });

  console.log("✅ 5 produtos criados");

  // ─── StockMovements (entrada inicial) ─────────────────────────────────────
  const allProducts = [camiseta, calca, vestido, bone, polo];

  for (const product of allProducts) {
    const movements = product.variants.map((variant) => ({
      productId: product.id,
      variantId: variant.id,
      type: MovementType.IN,
      quantityBefore: 0,
      quantityAfter: variant.quantity,
      delta: variant.quantity,
      reason: "Entrada inicial de estoque",
      performedBy: admin.name,
    }));

    await prisma.stockMovement.createMany({ data: movements });
  }

  console.log("✅ Movimentações iniciais registradas");
  console.log("\n🎉 Seed concluído com sucesso!");
  console.log("📧 Login: admin@lojaderoupas.com");
  console.log("🔑 Senha: admin123");
}

main()
  .catch((e) => {
    console.error("❌ Seed falhou:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import "dotenv/config";
import { PrismaClient, Gender, MovementType, CustomFieldType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Weighted quantity: 20% RED (1–5), 30% YELLOW (6–19), 50% GREEN (20–60) */
function weightedQty(): number {
  const r = Math.random();
  if (r < 0.20) return randInt(1, 5);
  if (r < 0.50) return randInt(6, 19);
  return randInt(20, 60);
}

// ─── Static Data ──────────────────────────────────────────────────────────────

const BRANDS = [
  "BasicWear", "DenimPro", "FashionFem", "UrbanCap", "PremiumLine",
  "TrendSet", "CasualStyle", "ModaViva", "UrbanFlow", "StyleMix",
  "VistaBella", "NovaTrend", "ElegantFit", "StreetWear", "AllDay",
  "BrasilModa", "GlamourFit", "ComfortWear", "FreshStyle", "ClassicLine",
  "FitZone", "LuxeWear", "AquaStyle", "MoveFree", "StoneWash",
];

const MATERIALS = ["Algodão", "Poliéster", "Viscose", "Linho", "Denim", "Seda", "Malha", "Flanela", "Nylon", "Elastano"];
const ORIGINS   = ["Brasil", "Argentina", "Itália", "Portugal", "China", "Índia", "Bangladesh", "Peru", "Turquia", "Vietnã"];

interface CategoryConfig {
  templates: string[];
  adjectives: string[];
  sizes: string[];
  colors: string[];
  genders: Gender[];
  prices: number[];
  variantCount: [number, number];
  descriptions: string[];
}

const CATEGORY_CONFIGS: Record<string, CategoryConfig> = {
  camisetas: {
    templates: [
      "Camiseta Básica", "Camiseta Polo", "Camiseta Estampada", "Regata",
      "Camiseta Oversized", "Camiseta Manga Longa", "Camiseta Gola V",
      "Camiseta Tie-Dye", "Camiseta Listrada", "Camiseta Dry-Fit",
      "Camiseta Henley", "Camiseta Cropped",
    ],
    adjectives: [
      "Premium", "Clássica", "Moderna", "Confort", "Sport", "Urban",
      "Fresh", "Slim", "Stone", "Velvet", "Essential", "Zero",
    ],
    sizes: ["PP", "P", "M", "G", "GG", "XGG"],
    colors: [
      "Branco", "Preto", "Azul Marinho", "Cinza Mescla", "Vermelho",
      "Verde Militar", "Rosa Claro", "Bege", "Amarelo", "Vinho",
      "Coral", "Laranja", "Off-White", "Bordô",
    ],
    genders: [Gender.MALE, Gender.FEMALE, Gender.UNISEX],
    prices: [39.9, 49.9, 59.9, 69.9, 79.9, 89.9, 99.9],
    variantCount: [2, 6],
    descriptions: [
      "Tecido macio e respirável, perfeito para o uso diário em qualquer estação.",
      "Corte moderno com acabamento premium, ideal para compor looks casuais e formais.",
      "Conforto e estilo juntos em uma peça versátil que combina com tudo.",
      "Fabricada com matéria-prima de alta qualidade, garante durabilidade e frescor.",
      "Design atemporal com toque suave ao toque, perfeita para o dia a dia.",
    ],
  },
  calcas: {
    templates: [
      "Calça Jeans", "Calça Social", "Calça Cargo", "Legging",
      "Calça de Moletom", "Calça Wide Leg", "Calça Skinny",
      "Calça Chino", "Calça Jogger", "Calça Flare",
      "Calça Cropped", "Calça Palazzo",
    ],
    adjectives: [
      "Slim", "Reta", "Confort", "Premium", "Urban", "Clássica",
      "Sport", "Moderna", "Vintage", "Destroyed", "High Waist", "Lavagem Média",
    ],
    sizes: ["36", "38", "40", "42", "44", "46", "48"],
    colors: [
      "Azul Claro", "Azul Escuro", "Preto", "Cinza", "Bege",
      "Branco", "Caqui", "Verde Militar", "Vinho", "Grafite",
    ],
    genders: [Gender.MALE, Gender.FEMALE, Gender.UNISEX],
    prices: [89.9, 119.9, 149.9, 179.9, 199.9, 229.9, 259.9],
    variantCount: [2, 5],
    descriptions: [
      "Corte impecável com tecido de alta resistência e ótimo caimento.",
      "Peça essencial do guarda-roupa com design pensado para máximo conforto.",
      "Modelagem moderna que valoriza a silhueta e garante liberdade de movimento.",
      "Acabamento cuidadoso com costuras reforçadas para maior durabilidade.",
      "Versátil e elegante, combina com diversas peças para múltiplos looks.",
    ],
  },
  vestidos: {
    templates: [
      "Vestido Midi", "Vestido Longo", "Vestido Curto", "Vestido Floral",
      "Vestido Tubinho", "Vestido Envelope", "Vestido Babado",
      "Vestido Ombro a Ombro", "Vestido Plissado", "Vestido Slip",
      "Vestido Wrap", "Vestido Evasê",
    ],
    adjectives: [
      "Elegante", "Casual", "Romântico", "Moderno", "Clássico",
      "Delicado", "Sofisticado", "Boho", "Vintage", "Chic",
      "Festivo", "Verão",
    ],
    sizes: ["PP", "P", "M", "G", "GG"],
    colors: [
      "Rosa", "Azul Serenity", "Branco", "Preto", "Floral Colorido",
      "Verde Esmeralda", "Vermelho", "Nude", "Lilás", "Estampado",
      "Amarelo Canário", "Terracota", "Azul Royal",
    ],
    genders: [Gender.FEMALE],
    prices: [99.9, 139.9, 169.9, 199.9, 249.9, 299.9, 349.9, 399.9],
    variantCount: [2, 4],
    descriptions: [
      "Peça atemporal que combina elegância e feminilidade com perfeição.",
      "Tecido leve e fluido que garante conforto durante todo o dia.",
      "Design exclusivo com acabamento premium, perfeita para diversas ocasiões.",
      "Modelagem que valoriza a silhueta feminina com muito estilo e sofisticação.",
      "Ideal para ocasiões especiais ou uso casual, com caimento impecável.",
    ],
  },
  acessorios: {
    templates: [
      "Boné Snapback", "Cinto de Couro", "Bolsa Tote", "Cachecol de Lã",
      "Meia Cano Alto", "Chapéu Bucket", "Pochete", "Mochila",
      "Carteira Slim", "Colar Minimalista", "Óculos de Sol", "Luvas de Couro",
    ],
    adjectives: [
      "Urban", "Premium", "Clássico", "Moderno", "Casual",
      "Esportivo", "Vintage", "Minimalista", "Luxo", "Retrô",
      "Street", "Statement",
    ],
    sizes: ["Único", "P", "M", "G"],
    colors: [
      "Preto", "Branco", "Marrom", "Bege", "Vermelho",
      "Azul Marinho", "Verde", "Cinza", "Caramelo",
    ],
    genders: [Gender.MALE, Gender.FEMALE, Gender.UNISEX],
    prices: [29.9, 49.9, 69.9, 89.9, 119.9, 149.9, 199.9],
    variantCount: [1, 3],
    descriptions: [
      "Acessório versátil que complementa qualquer look com personalidade.",
      "Acabamento de qualidade superior e materiais duráveis para uso prolongado.",
      "Design funcional e estiloso para quem busca praticidade sem abrir mão do estilo.",
      "Peça indispensável para completar produções do dia a dia.",
      "Fabricado com materiais premium que garantem durabilidade e elegância.",
    ],
  },
  shorts: {
    templates: [
      "Short Jeans", "Short de Moletom", "Short Esportivo",
      "Bermuda Cargo", "Short Floral", "Short Liso",
      "Bermuda Social", "Short Running", "Short de Tactel", "Short Ciclista",
    ],
    adjectives: [
      "Slim", "Confort", "Urban", "Sport", "Casual",
      "Premium", "Leve", "Fresco", "Relaxed", "Active",
    ],
    sizes: ["PP", "P", "M", "G", "GG", "XGG"],
    colors: [
      "Azul", "Preto", "Cinza", "Bege", "Branco",
      "Verde", "Vermelho", "Marinho", "Amarelo",
    ],
    genders: [Gender.MALE, Gender.FEMALE, Gender.UNISEX],
    prices: [59.9, 79.9, 99.9, 119.9, 139.9],
    variantCount: [2, 5],
    descriptions: [
      "Tecido leve e respirável ideal para os dias quentes e atividades ao ar livre.",
      "Corte moderno e confortável para quem não abre mão do estilo no calor.",
      "Peça prática e versátil, perfeita para praia, academia ou passeio.",
      "Design descontraído com acabamento de qualidade para uso intenso.",
      "Modelagem que garante liberdade de movimento com muito estilo.",
    ],
  },
  jaquetas: {
    templates: [
      "Jaqueta Jeans", "Jaqueta de Couro Sintético", "Jaqueta Bomber",
      "Casaco de Lã", "Jaqueta Corta-Vento", "Jaqueta Puffer",
      "Blazer Casual", "Sobretudo", "Jaqueta Militar", "Jaqueta Tricô",
    ],
    adjectives: [
      "Premium", "Clássica", "Urban", "Slim", "Oversized",
      "Moderna", "Vintage", "Esportiva", "Elegante", "Relaxed",
    ],
    sizes: ["P", "M", "G", "GG", "XGG"],
    colors: [
      "Preto", "Azul Índigo", "Bege", "Cinza", "Marrom",
      "Vinho", "Verde Militar", "Branco Off", "Caramelo",
    ],
    genders: [Gender.MALE, Gender.FEMALE, Gender.UNISEX],
    prices: [149.9, 199.9, 249.9, 299.9, 399.9, 499.9, 599.9],
    variantCount: [2, 4],
    descriptions: [
      "Peça indispensável para os dias mais frios, com caimento perfeito e muito estilo.",
      "Tecido de alta qualidade que alia proteção contra o frio e elegância.",
      "Design atemporal que combina com diversas peças para múltiplos looks.",
      "Acabamento premium com detalhes cuidadosos e materiais duráveis.",
      "Ideal para compor looks casuais ou formais com conforto e sofisticação.",
    ],
  },
  saias: {
    templates: [
      "Saia Midi", "Saia Curta", "Saia Longa", "Saia Plissada",
      "Saia Jeans", "Saia Assimétrica", "Saia Envelope",
      "Saia Lápis", "Saia Rodada", "Saia de Tule",
    ],
    adjectives: [
      "Elegante", "Casual", "Moderna", "Romântica", "Clássica",
      "Boho", "Chic", "Sofisticada", "Verão", "Festa",
    ],
    sizes: ["PP", "P", "M", "G", "GG"],
    colors: [
      "Preto", "Azul", "Rosa Antigo", "Branco", "Floral",
      "Xadrez", "Nude", "Verde Sage", "Terracota", "Lilás",
    ],
    genders: [Gender.FEMALE],
    prices: [69.9, 99.9, 129.9, 159.9, 199.9, 239.9],
    variantCount: [2, 4],
    descriptions: [
      "Peça feminina e versátil que adiciona elegância a qualquer produção.",
      "Design sofisticado com tecido de qualidade e caimento impecável.",
      "Ideal para compor looks de trabalho ou passeio com muito estilo.",
      "Modelagem que valoriza a silhueta com conforto e liberdade de movimento.",
      "Peça atemporal que combina facilmente com blusas e camisetas variadas.",
    ],
  },
  macacoes: {
    templates: [
      "Macacão Jeans", "Macacão de Linho", "Macacão Esportivo",
      "Macacão Floral", "Macacão Básico", "Macacão Wide Leg",
      "Macacão Curto", "Macacão com Babados",
    ],
    adjectives: [
      "Slim", "Relaxado", "Premium", "Vintage", "Moderno",
      "Casual", "Elegante", "Boho",
    ],
    sizes: ["PP", "P", "M", "G", "GG"],
    colors: [
      "Azul Médio", "Preto", "Bege", "Branco", "Verde Oliva",
      "Estampado", "Rosa Blush", "Terracota",
    ],
    genders: [Gender.FEMALE, Gender.UNISEX],
    prices: [149.9, 199.9, 249.9, 299.9, 349.9],
    variantCount: [2, 4],
    descriptions: [
      "Peça prática e estilosa que dispensa combinações — um look completo em uma só peça.",
      "Design moderno com tecido confortável e acabamento de qualidade.",
      "Versátil e charmoso, perfeito para ocasiões casuais e semi-formais.",
      "Modelagem pensada para valorizar a silhueta com conforto e praticidade.",
      "Peça coringa do guarda-roupa que combina estilo e funcionalidade.",
    ],
  },
};

// Distribution: 500 products across 8 categories
const DISTRIBUTION: Record<string, number> = {
  camisetas: 110,
  calcas:     85,
  vestidos:   70,
  acessorios: 55,
  shorts:     60,
  jaquetas:   55,
  saias:      40,
  macacoes:   25,
};

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log("Seeding database...");

  // ─── Clear existing data ───────────────────────────────────────────────────
  await prisma.stockMovement.deleteMany();
  await prisma.customFieldValue.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customField.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  console.log("Existing data cleared.");

  // ─── Admin user ───────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: { email: "admin@lojaderoupas.com", passwordHash, name: "Administrador" },
  });
  console.log("Admin created:", admin.email);

  // ─── Categories ───────────────────────────────────────────────────────────
  const categoryRecords = await Promise.all([
    prisma.category.create({ data: { name: "Camisetas",   slug: "camisetas"   } }),
    prisma.category.create({ data: { name: "Calças",      slug: "calcas"      } }),
    prisma.category.create({ data: { name: "Vestidos",    slug: "vestidos"    } }),
    prisma.category.create({ data: { name: "Acessórios",  slug: "acessorios"  } }),
    prisma.category.create({ data: { name: "Shorts",      slug: "shorts"      } }),
    prisma.category.create({ data: { name: "Jaquetas",    slug: "jaquetas"    } }),
    prisma.category.create({ data: { name: "Saias",       slug: "saias"       } }),
    prisma.category.create({ data: { name: "Macacões",    slug: "macacoes"    } }),
  ]);
  const categoriesMap: Record<string, (typeof categoryRecords)[number]> = {
    camisetas:  categoryRecords[0],
    calcas:     categoryRecords[1],
    vestidos:   categoryRecords[2],
    acessorios: categoryRecords[3],
    shorts:     categoryRecords[4],
    jaquetas:   categoryRecords[5],
    saias:      categoryRecords[6],
    macacoes:   categoryRecords[7],
  };
  console.log("8 categories created.");

  // ─── Suppliers ────────────────────────────────────────────────────────────
  const suppliers = await Promise.all([
    prisma.supplier.create({ data: { name: "Têxtil Sul Ltda",       contact: "João Silva",       email: "joao@textilsul.com",      phone: "(51) 99999-0001" } }),
    prisma.supplier.create({ data: { name: "Moda & Cia",            contact: "Maria Oliveira",   email: "maria@modaecia.com",      phone: "(11) 98888-0002" } }),
    prisma.supplier.create({ data: { name: "Fashion Brasil S/A",    contact: "Carlos Mendes",    email: "carlos@fashionbr.com",    phone: "(21) 97777-0003" } }),
    prisma.supplier.create({ data: { name: "Confecções Norte Ltda", contact: "Ana Paula Rocha",  email: "ana@confnorte.com",       phone: "(92) 96666-0004" } }),
    prisma.supplier.create({ data: { name: "Estilo Certo ME",       contact: "Ricardo Gomes",    email: "ricardo@estilocerto.com", phone: "(41) 95555-0005" } }),
  ]);
  console.log("5 suppliers created.");

  // ─── Custom Fields ────────────────────────────────────────────────────────
  const [campoMaterial, campoImportado, campoOrigem] = await Promise.all([
    prisma.customField.create({
      data: { label: "Material", type: CustomFieldType.SELECT, options: MATERIALS, isRequired: false, order: 1 },
    }),
    prisma.customField.create({
      data: { label: "Importado", type: CustomFieldType.BOOLEAN, isRequired: false, order: 2 },
    }),
    prisma.customField.create({
      data: { label: "País de Origem", type: CustomFieldType.TEXT, isRequired: false, order: 3 },
    }),
  ]);
  console.log("3 custom fields created.");

  // ─── Generate & insert 500 products ───────────────────────────────────────
  const BATCH_SIZE = 20;
  let totalCreated = 0;

  for (const [slug, count] of Object.entries(DISTRIBUTION)) {
    const category = categoriesMap[slug];
    const config   = CATEGORY_CONFIGS[slug];

    // Build product payloads for this category
    const payloads = Array.from({ length: count }, () => {
      const template  = pick(config.templates);
      const adjective = pick(config.adjectives);
      const brand     = pick(BRANDS);
      const gender    = pick(config.genders);
      const price     = pick(config.prices);
      const supplier  = pick(suppliers);
      const desc      = pick(config.descriptions);

      // Generate unique size+color combinations for this product
      const numVariants = randInt(...config.variantCount);
      const used = new Set<string>();
      const variants: { size: string; color: string; quantity: number }[] = [];

      for (let attempt = 0; attempt < numVariants * 4 && variants.length < numVariants; attempt++) {
        const size  = pick(config.sizes);
        const color = pick(config.colors);
        const key   = `${size}__${color}`;
        if (!used.has(key)) {
          used.add(key);
          variants.push({ size, color, quantity: weightedQty() });
        }
      }

      return {
        name:        `${template} ${adjective}`,
        description: desc,
        price,
        brand,
        gender,
        categoryId:  category.id,
        supplierId:  supplier.id,
        variants,
        customFields: {
          materialId:   campoMaterial.id,
          importadoId:  campoImportado.id,
          origemId:     campoOrigem.id,
          material:     pick(MATERIALS),
          importado:    Math.random() < 0.25 ? "true" : "false",
          origem:       pick(ORIGINS),
        },
      };
    });

    // Insert in batches
    for (let i = 0; i < payloads.length; i += BATCH_SIZE) {
      const batch = payloads.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (payload) => {
          const product = await prisma.product.create({
            data: {
              name:        payload.name,
              description: payload.description,
              price:       payload.price,
              brand:       payload.brand,
              gender:      payload.gender,
              categoryId:  payload.categoryId,
              supplierId:  payload.supplierId,
              variants: {
                create: payload.variants,
              },
              customFieldValues: {
                create: [
                  { customFieldId: payload.customFields.materialId,  value: payload.customFields.material  },
                  { customFieldId: payload.customFields.importadoId, value: payload.customFields.importado },
                  { customFieldId: payload.customFields.origemId,    value: payload.customFields.origem    },
                ],
              },
            },
            include: { variants: true },
          });

          await prisma.stockMovement.createMany({
            data: product.variants.map((v) => ({
              productId:      product.id,
              variantId:      v.id,
              type:           MovementType.IN,
              quantityBefore: 0,
              quantityAfter:  v.quantity,
              delta:          v.quantity,
              reason:         "Entrada inicial de estoque",
              performedBy:    admin.name,
            })),
          });
        })
      );

      totalCreated += batch.length;
      console.log(`  [${slug}] ${Math.min(i + BATCH_SIZE, payloads.length)}/${payloads.length} — total: ${totalCreated}/500`);
    }
  }

  console.log("\nSeed concluido com sucesso!");
  console.log(`Produtos criados: ${totalCreated}`);
  console.log("Login: admin@lojaderoupas.com");
  console.log("Senha: admin123");
}

main()
  .catch((e) => {
    console.error("Seed falhou:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

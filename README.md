# Loja de Roupas — Controle de Estoque

Aplicativo web de controle de estoque para loja de roupas, construído com Next.js 16 (App Router), Prisma, PostgreSQL e shadcn/ui.

## Funcionalidades

- **Autenticação** — Login/logout com NextAuth.js e bcrypt
- **Estoque Geral** — Tabela paginada com busca, filtros por categoria/gênero/fornecedor/badge e ordenação
- **Badges de Estoque** — Por variante: 🔴 Crítico (≤5) / 🟡 Baixo (6–19) / 🟢 OK (>20)
- **Produtos** — CRUD completo com galeria de imagens (Cloudinary), variantes independentes (size + color + quantity) e campos personalizados
- **Variantes** — Cada variante tem quantidade totalmente independente; nunca somadas ou agrupadas
- **Movimentações** — Histórico de estoque por variante (IN/OUT/ADJUSTMENT) com filtros
- **Categorias, Fornecedores, Campos Personalizados** — CRUD nas configurações
- **Alertas por E-mail** — Notificação via Resend quando quantity ≤ 5, com throttle de 24h por variante

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 + App Router |
| Linguagem | TypeScript (strict mode) |
| Banco de Dados | PostgreSQL + Prisma ORM |
| Autenticação | NextAuth.js v5 |
| UI | shadcn/ui + Tailwind CSS v4 |
| Upload de Imagens | Cloudinary |
| E-mails | Resend |

## Pré-requisitos

- Node.js 18+
- PostgreSQL 14+
- Conta Cloudinary (para upload de imagens)
- Conta Resend (para alertas de e-mail)

## Setup Local

1. Clone o repositório e instale as dependências:

```bash
npm install
```

2. Copie o `.env.example` e preencha as variáveis:

```bash
cp .env.example .env
```

3. Configure as variáveis de ambiente no `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/lojaderoupas"
NEXTAUTH_SECRET="gere-com-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"
CLOUDINARY_CLOUD_NAME="seu-cloud-name"
CLOUDINARY_API_KEY="sua-api-key"
CLOUDINARY_API_SECRET="seu-api-secret"
RESEND_API_KEY="re_sua-chave"
ADMIN_EMAIL="admin@seudominio.com"
```

4. Execute as migrations do banco:

```bash
npx prisma migrate dev
```

5. Popule o banco com dados de exemplo:

```bash
npm run seed
```

6. Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000)

**Login padrão (seed):**
- E-mail: `admin@lojaderoupas.com`
- Senha: `admin123`

## Comandos

```bash
npm run dev      # Servidor de desenvolvimento
npm run build    # Build de produção
npm run start    # Iniciar servidor de produção
npm run lint     # Executar ESLint
npm run seed     # Popular banco com dados de exemplo
npx prisma migrate dev   # Rodar migrations
npx prisma studio        # Interface visual do banco
```

## Estrutura do Projeto

```
app/
  (dashboard)/          # Rotas protegidas
    page.tsx            # Estoque geral
    products/           # CRUD de produtos
    stock/movements/    # Histórico de movimentações
    settings/           # Categorias, fornecedores, campos
  api/
    auth/               # NextAuth routes
    upload/             # Upload para Cloudinary
  login/                # Página de login
components/
  layout/               # Sidebar, Header, ConfirmDialog
  products/             # ProductForm, VariantManager, ImageUploader
  stock/                # StockBadge, MovementTimeline
  ui/                   # shadcn/ui components
lib/
  prisma.ts             # Singleton Prisma client
  auth.ts               # Configuração NextAuth
  cloudinary.ts         # Upload/delete de imagens
  resend.ts             # Envio de e-mails
  alertThrottle.ts      # Lógica de throttle por variante
  stockUtils.ts         # Utilitários de badge
actions/                # Server Actions (products, categories, etc.)
prisma/
  schema.prisma         # Schema completo
  seed.ts               # Dados de exemplo
```

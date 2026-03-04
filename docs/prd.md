# PRD — Aplicativo Web de Controle de Estoque para Loja de Roupas

## Visão Geral

Aplicativo web completo de controle de estoque para uma loja de roupas, desenvolvido sobre o projeto Next.js já existente. Deve seguir boas práticas de clean code, SOLID e DRY, com foco em segurança e escalabilidade.

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16+ com App Router |
| Linguagem | TypeScript (strict mode) |
| Banco de Dados | PostgreSQL + Prisma ORM |
| Autenticação | NextAuth.js (sessão única de admin com credenciais) |
| UI / Componentes | shadcn/ui + Tailwind CSS |
| Upload de Imagens | Cloudinary (múltiplas fotos por produto) |
| Envio de E-mails | Resend |
| Deploy | Vercel |

---

## Modelagem do Banco de Dados (Prisma Schema)

### Product
- `id`, `name`, `description`, `price`, `brand`
- `gender` — ENUM: `MALE`, `FEMALE`, `UNISEX`, `KIDS`
- `categoryId` → FK para `Category`
- `supplierId` → FK para `Supplier`
- `images` → relação com `ProductImage`
- `variants` → relação com `ProductVariant`
- `customFieldValues` → relação com `CustomFieldValue`
- `lastAlertSentAt` — timestamp do último alerta de estoque (throttle por produto, complementado por throttle por variante)
- `createdAt`, `updatedAt`

### ProductVariant
- `id`, `productId`, `size` (ex: PP, P, M, G, GG, XGG, ou numérico), `color`, `quantity`
- `lastAlertSentAt` — timestamp do último alerta desta variante específica (throttle de 24h por `variantId`)
- **Regra crítica:** cada variante representa uma combinação única de `size` + `color` com `quantity` totalmente independente. Nunca somar ou agrupar quantidades entre variantes.

### ProductImage
- `id`, `productId`, `url` (Cloudinary URL), `publicId` (Cloudinary public_id), `isPrimary`, `order`

### Category
- `id`, `name`, `slug`, `createdAt`

### Supplier
- `id`, `name`, `contact`, `email`, `phone`, `createdAt`

### CustomField
- `id`, `label`, `type` — ENUM: `TEXT`, `NUMBER`, `BOOLEAN`, `SELECT`
- `options` (JSON, para tipo SELECT), `isRequired`, `order`, `createdAt`

### CustomFieldValue
- `id`, `productId`, `customFieldId`, `value`

### StockMovement
- `id`, `productId`, `variantId` → FK obrigatório para `ProductVariant`
- `type` — ENUM: `IN`, `OUT`, `ADJUSTMENT`
- `quantityBefore`, `quantityAfter`, `delta`, `reason`, `createdAt`, `performedBy`
- **Regra crítica:** toda movimentação pertence a uma variante específica (`variantId`), nunca ao produto genérico.

### User
- `id`, `email`, `passwordHash`, `name`, `createdAt`

---

## Funcionalidades

### 1. Autenticação
- Login com e-mail e senha via NextAuth.js Credentials Provider
- Senha armazenada com bcrypt
- Todas as rotas protegidas por middleware de sessão
- Página de login dedicada em `/login`

### 2. Página de Estoque Geral (`/`)
- Tabela paginada com todos os produtos
- Colunas: foto principal (thumbnail), nome, categoria, marca, gênero, preço, badges de variantes
- **Badge por variante** (nunca somado): verde (qty > 20), amarelo (qty 6–19), vermelho (qty ≤ 5)
- Na listagem geral, exibir o **badge mais crítico** do produto (🔴 > 🟡 > 🟢) com tooltip
- Searchbar global com debounce (busca por nome, marca, categoria, fornecedor)
- Filtros: categoria, gênero, status do badge crítico, fornecedor
- Ordenação por colunas (nome, preço, data de atualização)
- Ações por linha: ver detalhes, editar, excluir (com modal de confirmação)

### 3. Página de Detalhe do Produto (`/products/[id]`)
- Galeria de imagens com foto principal em destaque e miniaturas navegáveis
- Exibição de todos os campos: nome, descrição, categoria, marca, fornecedor, gênero, preço
- **Tabela de variantes** — uma linha por combinação tamanho + cor, com badge individual por linha
- Campos personalizados ativos exibidos
- Histórico de movimentações filtrado por variante (seletor para alternar entre variantes)
- Botões: editar produto, voltar ao estoque

### 4. Cadastro e Edição de Produto (`/products/new` e `/products/[id]/edit`)
- Formulário com validação via `react-hook-form` + `zod`
- Upload de múltiplas imagens via Cloudinary (drag-and-drop, reordenável, definir foto principal)
- Campos obrigatórios: nome, categoria, preço, gênero, marca, fornecedor, descrição, ≥1 variante, ≥1 foto
- **Seção de variantes:** cada linha tem `size`, `color` e `quantity` independentes; nova linha = nova `ProductVariant` no banco
- Validação de unicidade: duas variantes com mesmo `size` + `color` no mesmo produto são bloqueadas
- Seção de campos personalizados: exibe todos os `CustomField` ativos
- Modal de confirmação antes de excluir produto
- Modal de confirmação antes de excluir variante individual (com aviso de perda do histórico)

### 5. Gerenciamento de Categorias (`/settings/categories`)
- Criar, listar, renomear e excluir categorias
- Confirmação ao excluir: verificar produtos vinculados; alertar ou bloquear exclusão

### 6. Gerenciamento de Fornecedores (`/settings/suppliers`)
- Criar, listar, editar e excluir fornecedores
- Confirmação ao excluir com verificação de produtos vinculados

### 7. Gerenciamento de Campos Personalizados (`/settings/custom-fields`)
- Listar, criar, editar e excluir campos personalizados
- Tipos: texto, número, booleano, seleção (com opções configuráveis)
- Confirmação ao excluir (aviso: valores preenchidos nos produtos serão removidos)
- Reordenação via drag-and-drop

### 8. Histórico de Movimentações (`/stock/movements`)
- Toda alteração de `quantity` de uma variante gera um `StockMovement` vinculado ao `variantId`
- Salva `quantityBefore`, `quantityAfter` e `delta`
- Página de histórico geral com filtros: produto, variante (tamanho/cor), tipo (IN/OUT/ADJUSTMENT), data
- Na página do produto: timeline por variante selecionada (não timeline genérica do produto)

### 9. Alertas de Estoque Baixo por E-mail
- Ao salvar/atualizar produto, verificar variante por variante se `quantity ≤ 5`
- Disparo via Resend para o e-mail do admin cadastrado
- Conteúdo do e-mail: nome do produto, tamanho, cor, quantidade atual e link direto para o produto
- **Throttle de 24h por `variantId`** — cada variante tem seu próprio controle de último alerta (`lastAlertSentAt` na `ProductVariant`)

---

## Estrutura de Pastas (App Router)

```
/app
  /login
  /(dashboard)
    /page.tsx                        → Estoque geral
    /products
      /new/page.tsx
      /[id]/page.tsx
      /[id]/edit/page.tsx
    /stock
      /movements/page.tsx
    /settings
      /custom-fields/page.tsx
      /categories/page.tsx
      /suppliers/page.tsx
/components
  /ui                                → shadcn/ui components
  /products                          → ProductCard, ProductTable, VariantManager, ImageGallery
  /stock                             → StockBadge, MovementTimeline
  /forms                             → ProductForm, CustomFieldForm
  /layout                            → Sidebar, Header, ConfirmDialog
/lib
  /prisma.ts
  /cloudinary.ts
  /resend.ts
  /auth.ts
  /env.ts                            → Variáveis de ambiente tipadas e validadas com Zod
  /validations                       → Schemas Zod
/actions                             → Server Actions por domínio
/hooks                               → useDebounce, useStockAlert, etc.
/types                               → Tipos e interfaces globais
```

---

## Regras e Boas Práticas

- Usar **Server Actions** do Next.js para mutações (criar, editar, excluir)
- Usar **React Server Components** onde possível para listagens e páginas de detalhe
- Validação de dados no servidor com **Zod** em todas as actions
- Tratamento de erros com feedback visual (toasts via shadcn/ui)
- Toda exclusão (produto, categoria, campo, variante, imagem) exige **modal de confirmação**
- Imagens deletadas devem ser removidas também do Cloudinary via `publicId`
- **Nunca somar ou agrupar quantidades de variantes diferentes** — cada `ProductVariant` é uma unidade de estoque independente
- Senhas sempre armazenadas com `bcrypt`, nunca em texto puro
- Variáveis de ambiente tipadas e validadas com Zod em `lib/env.ts`
- Código comentado nos trechos de lógica complexa (movimentações por variante, throttle por variante, campos dinâmicos)

---

## Ordem de Implementação

1. Setup inicial: Prisma + PostgreSQL + shadcn/ui + NextAuth
2. Schema completo do Prisma com seeds de exemplo
3. Autenticação (login/logout/middleware)
4. CRUD de Categorias, Fornecedores e Campos Personalizados
5. CRUD completo de Produtos com variantes e galeria (Cloudinary)
6. Página de estoque geral: searchbar, filtros, badges, paginação
7. Página de detalhe do produto com tabela de variantes individuais
8. Histórico de movimentações por variante
9. Alertas por e-mail com throttle por variante (Resend)
10. Polimento de UI, responsividade e tratamento de erros

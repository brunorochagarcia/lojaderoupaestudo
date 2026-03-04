# Prompt: Aplicativo Web de Controle de Estoque para Loja de Roupas

## Contexto e Papel

Atue como um desenvolvedor de sistemas Sênior com ampla experiência em Next.js, TypeScript, Prisma e arquitetura de aplicações SaaS. Dentro do projeto ja criado em que estamos atuando, desenvolveremos um aplicativo web completo de controle de estoque para uma loja de roupas, seguindo boas práticas de código (clean code, solid e dry), segurança e escalabilidade.

---

## Stack Tecnológica

- **Framework:** Next.js 16+ com App Router
- **Linguagem:** TypeScript (strict mode)
- **Banco de Dados:** PostgreSQL + Prisma ORM
- **Autenticação:** NextAuth.js (sessão única de admin com credenciais)
- **UI/Componentes:** shadcn/ui + Tailwind CSS
- **Upload e Armazenamento de Imagens:** Cloudinary (múltiplas fotos por produto)
- **Envio de E-mails:** Resend
- **Deploy:** Vercel

---

## Arquitetura e Modelagem do Banco de Dados

### Modelos principais (Prisma Schema):

**Product** — Produto de roupa principal
- `id`, `name`, `description`, `price`, `brand`, `gender` (ENUM: MALE, FEMALE, UNISEX, KIDS)
- `categoryId` → FK para `Category`
- `supplierId` → FK para `Supplier`
- `images` → relação com `ProductImage` (galeria)
- `variants` → relação com `ProductVariant` (estoque por tamanho/cor)
- `customFieldValues` → relação com `CustomFieldValue`
- `lastAlertSentAt` → timestamp do último alerta de estoque enviado (throttle)
- `createdAt`, `updatedAt`

**ProductVariant** — Estoque por variante (tamanho + cor)
- `id`, `productId`, `size` (ex: PP, P, M, G, GG, XGG, ou numérico), `color`, `quantity`
- ⚠️ Cada variante representa uma combinação única de tamanho + cor com seu próprio `quantity` independente
- O badge de estoque é calculado e exibido **por variante individualmente** — nunca somado ou agrupado
- Uma variante com `size: "M"` e `color: "Azul"` tem sua quantidade completamente separada de `size: "G"` e `color: "Azul"` do mesmo produto

**ProductImage** — Galeria de fotos
- `id`, `productId`, `url` (Cloudinary URL), `publicId` (Cloudinary public_id), `isPrimary`, `order`

**Category** — Categorias gerenciáveis
- `id`, `name`, `slug`, `createdAt`

**Supplier** — Fornecedores
- `id`, `name`, `contact`, `email`, `phone`, `createdAt`

**CustomField** — Campos personalizados globais (ex: "Material", "Coleção")
- `id`, `label`, `type` (ENUM: TEXT, NUMBER, BOOLEAN, SELECT), `options` (JSON, para tipo SELECT), `isRequired`, `order`, `createdAt`

**CustomFieldValue** — Valores dos campos personalizados por produto
- `id`, `productId`, `customFieldId`, `value`

**StockMovement** — Histórico de movimentações
- `id`, `productId`, `variantId` → FK obrigatório para `ProductVariant` (toda movimentação pertence a uma variante específica, nunca ao produto genérico)
- `type` (ENUM: IN, OUT, ADJUSTMENT), `quantityBefore`, `quantityAfter`, `delta` (diferença aplicada), `reason`, `createdAt`, `performedBy`

**User** — Usuário admin
- `id`, `email`, `passwordHash`, `name`, `createdAt`

---

## Funcionalidades Detalhadas

### 1. Autenticação
- Login simples com e-mail e senha (NextAuth.js + Credentials Provider)
- Senha armazenada com bcrypt
- Todas as rotas protegidas por middleware de sessão
- Página de login dedicada (`/login`)

### 2. Página de Estoque Geral (`/`)
- Tabela paginada com todos os produtos listados
- Colunas visíveis: foto principal (thumbnail), nome, categoria, marca, gênero, preço, lista de variantes com seus badges individuais
- **Badge de Estoque** aplicado **por variante individualmente**, nunca somado. Cada combinação tamanho/cor exibe seu próprio badge:
  - 🟢 **Verde** → `quantity` da variante > 20
  - 🟡 **Amarelo** → `quantity` da variante entre 6 e 19 (inclusive)
  - 🔴 **Vermelho** → `quantity` da variante ≤ 5
- Na listagem geral, exibir o **badge mais crítico** do produto (prioridade: 🔴 > 🟡 > 🟢) como indicador de alerta rápido, com tooltip explicando que representa a variante mais crítica
- **Searchbar** global com debounce (busca por nome, marca, categoria, fornecedor)
- Filtros por: categoria (dropdown), gênero (dropdown), status do badge mais crítico (vermelho/amarelo/verde), fornecedor
- Ordenação por colunas (nome, preço, data de atualização)
- Botão de ação por linha: ver detalhes, editar, excluir (com modal de confirmação)

### 3. Página de Detalhe do Produto (`/products/[id]`)
- Galeria de imagens com foto principal em destaque e miniaturas navegáveis
- Exibição de todos os campos: nome, descrição, categoria, marca, fornecedor, gênero, preço
- **Tabela de variantes** com uma linha por combinação tamanho + cor, exibindo:
  - Tamanho, cor, quantidade e badge individual daquela variante
  - As variantes NÃO são agrupadas nem somadas — cada linha é independente
- Exibição dos campos personalizados ativos
- Histórico de movimentações filtrado por variante (com seletor para alternar entre variantes)
- Botões de editar produto e voltar ao estoque

### 4. Cadastro e Edição de Produto (`/products/new` e `/products/[id]/edit`)
- Formulário com validação via `react-hook-form` + `zod`
- Upload de múltiplas imagens via Cloudinary (drag-and-drop, reordenável, definir foto principal)
- Campos obrigatórios: nome, categoria, preço, gênero, marca, fornecedor, descrição, ao menos uma variante, ao menos uma foto
- **Seção de variantes:** cada variante é uma linha com campos `size`, `color` e `quantity` próprios e independentes. Ao adicionar uma nova linha, ela cria uma nova `ProductVariant` no banco — nunca altera a quantidade de outra variante existente
- Validação de unicidade: não permitir duas variantes com o mesmo `size` + `color` no mesmo produto
- Seção de campos personalizados: exibe todos os CustomFields ativos para preenchimento
- Confirmação antes de excluir produto (modal: "Tem certeza que deseja excluir [nome]? Esta ação não pode ser desfeita.")
- Confirmação antes de excluir uma variante individual (modal: "Excluir a variante [Tamanho/Cor] irá apagar seu histórico de movimentações. Confirmar?")

### 5. Gerenciamento de Categorias
- Dropdown (context menu) na listagem com opções: renomear, excluir (com confirmação)
- Página ou modal de gerenciamento de categorias: criar, listar, editar, excluir
- Confirmação ao excluir categoria (verificar se há produtos vinculados; alertar ou bloquear exclusão)

### 6. Gerenciamento de Campos Personalizados (`/settings/custom-fields`)
- Listar todos os campos personalizados criados
- Criar novo campo: definir label, tipo (texto, número, booleano, seleção), se é obrigatório, ordem de exibição
- Editar campo existente
- Excluir campo (com confirmação e aviso de que os valores preenchidos nos produtos serão removidos)
- Reordenar campos via drag-and-drop

### 7. Histórico de Movimentações de Estoque
- Toda alteração de `quantity` de uma variante deve gerar um `StockMovement` vinculado ao `variantId` específico daquela variante — nunca ao produto como um todo
- O registro deve salvar `quantityBefore`, `quantityAfter` e `delta` para rastreabilidade precisa por variante
- Página de histórico geral (`/stock/movements`) com filtros por produto, variante (tamanho/cor), tipo (entrada/saída/ajuste) e data
- Na página do produto, exibir timeline por variante selecionada (não uma timeline genérica do produto inteiro)

### 8. Alertas de Estoque Baixo por E-mail
- Ao salvar/atualizar um produto, verificar **variante por variante** se alguma ficou com `quantity ≤ 5`
- O alerta identifica a variante afetada com precisão: nome do produto + tamanho + cor + quantidade atual
- Se sim, disparar e-mail via **Resend** para o e-mail do admin cadastrado
- E-mail deve conter: nome do produto, tamanho e cor da variante afetada, quantidade atual e link direto para o produto
- Implementar throttle de 24h por `variantId` (não por produto) — cada variante tem seu próprio controle de último alerta enviado, para que uma variante crítica não seja silenciada pelo throttle de outra variante do mesmo produto

---

## Estrutura de Pastas Sugerida (App Router)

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
  /validations                       → Schemas Zod
/actions                             → Server Actions por domínio
/hooks                               → useDebounce, useStockAlert, etc.
/types                               → Tipos e interfaces globais
```

---

## Regras e Boas Práticas a Seguir

- Usar **Server Actions** do Next.js 14 para mutações (criar, editar, excluir)
- Usar **React Server Components** onde possível para listagens e páginas de detalhe
- Validação de dados no servidor com **Zod** em todas as actions
- Tratamento de erros consistente com feedback visual (toasts via shadcn/ui)
- Toda exclusão de produto, categoria, campo, variante ou imagem deve exigir **confirmação em modal** antes de prosseguir
- Imagens deletadas do produto devem ser removidas também do Cloudinary (usar `publicId`)
- Nunca somar ou agrupar quantidades de variantes diferentes — cada `ProductVariant` é uma unidade de estoque independente
- Senhas nunca armazenadas em texto puro; sempre `bcrypt`
- Variáveis de ambiente tipadas e validadas com Zod no `env.ts`
- Código comentado nos trechos de lógica mais complexa (movimentações por variante, throttle por variante, campos dinâmicos)

---

## Entregáveis Esperados

Desenvolva o projeto de forma incremental, na seguinte ordem de prioridade:

1. Setup inicial: Next.js + TypeScript + Prisma + PostgreSQL + shadcn/ui + NextAuth
2. Schema completo do Prisma com seeds de exemplo
3. Autenticação (login/logout/middleware de proteção)
4. CRUD de Categorias, Fornecedores e Campos Personalizados
5. CRUD completo de Produtos com variantes independentes e galeria de imagens (Cloudinary)
6. Página de estoque geral com searchbar, filtros, badges por variante e paginação
7. Página de detalhe do produto com tabela de variantes individuais
8. Histórico de movimentações por variante
9. Sistema de alertas por e-mail com throttle por variante (Resend)
10. Polimento de UI, responsividade e tratamento de erros


Tarefa: - Transformar esse arquivo no PRD do projeto e esperar nova instrução

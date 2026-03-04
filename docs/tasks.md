# Task List — App de Controle de Estoque (Loja de Roupas)

> **Instruções para a IA:** Execute as tarefas estritamente nesta ordem. Cada tarefa deve ser concluída e validada antes de avançar para a próxima. Nunca pule etapas. Ao final de cada fase, liste os arquivos criados/modificados e confirme que não há erros de TypeScript ou build.

---

## FASE 1 — Setup e Configuração do Projeto

- [ ] **1.1** Inicializar projeto Next.js 16+ com App Router e TypeScript em strict mode (`npx create-next-app@latest`)
- [ ] **1.2** Instalar e configurar Tailwind CSS
- [ ] **1.3** Instalar e inicializar shadcn/ui (`npx shadcn-ui@latest init`); adicionar os componentes: `button`, `input`, `dialog`, `dropdown-menu`, `toast`, `badge`, `table`, `card`, `form`, `select`, `separator`, `avatar`, `skeleton`, `tooltip`
- [ ] **1.4** Instalar dependências principais: `prisma`, `@prisma/client`, `next-auth`, `bcryptjs`, `zod`, `react-hook-form`, `@hookform/resolvers`, `cloudinary`, `resend`, `@tanstack/react-table`, `sonner`, `lucide-react`
- [ ] **1.5** Criar e validar o arquivo `src/env.ts` com todas as variáveis de ambiente tipadas via Zod: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, `ADMIN_EMAIL`
- [ ] **1.6** Criar arquivo `.env.example` documentado com todas as variáveis necessárias
- [ ] **1.7** Configurar o arquivo `tsconfig.json` com path aliases (`@/*` apontando para `src/*`)

---

## FASE 2 — Banco de Dados e Schema Prisma

- [ ] **2.1** Inicializar Prisma (`npx prisma init`) e configurar `DATABASE_URL` no `.env`
- [ ] **2.2** Criar o schema completo em `prisma/schema.prisma` com os modelos: `User`, `Product`, `ProductVariant`, `ProductImage`, `Category`, `Supplier`, `CustomField`, `CustomFieldValue`, `StockMovement`
- [ ] **2.3** Definir todos os ENUMs: `Gender` (MALE, FEMALE, UNISEX, KIDS), `MovementType` (IN, OUT, ADJUSTMENT), `CustomFieldType` (TEXT, NUMBER, BOOLEAN, SELECT)
- [ ] **2.4** Garantir no modelo `ProductVariant`:
  - Campos `size`, `color`, `quantity` obrigatórios
  - Campo `lastAlertSentAt DateTime?` para throttle de alerta por variante
  - Constraint de unicidade composta: `@@unique([productId, size, color])` para impedir variantes duplicadas no mesmo produto
- [ ] **2.5** Garantir no modelo `StockMovement`:
  - `variantId` obrigatório (FK para `ProductVariant`) — movimentações nunca são registradas no produto genérico
  - Campos `quantityBefore`, `quantityAfter` e `delta` para rastreabilidade precisa
- [ ] **2.6** Revisar todos os relacionamentos, índices e comportamentos `onDelete` no schema
- [ ] **2.7** Rodar a primeira migration (`npx prisma migrate dev --name init`)
- [ ] **2.8** Criar o arquivo `prisma/seed.ts` com dados de exemplo: 1 usuário admin, 4 categorias, 2 fornecedores, 3 campos personalizados e 5 produtos — cada produto com ao menos 3 variantes de tamanho/cor distintas com quantidades variadas (incluir ao menos uma variante em cada faixa de badge: verde, amarela e vermelha)
- [ ] **2.9** Configurar o script de seed no `package.json` e rodar (`npx prisma db seed`)
- [ ] **2.10** Criar o singleton de conexão Prisma em `src/lib/prisma.ts`

---

## FASE 3 — Autenticação

- [ ] **3.1** Criar o arquivo `src/lib/auth.ts` com configuração do NextAuth.js usando Credentials Provider
- [ ] **3.2** Implementar verificação de senha com `bcryptjs` na lógica do Credentials Provider
- [ ] **3.3** Criar a Route Handler de autenticação em `src/app/api/auth/[...nextauth]/route.ts`
- [ ] **3.4** Criar o middleware de proteção de rotas em `src/middleware.ts` — todas as rotas exceto `/login` devem exigir sessão ativa
- [ ] **3.5** Criar a página de login em `src/app/login/page.tsx` com formulário (e-mail + senha), validação Zod e feedback de erro
- [ ] **3.6** Criar o componente de header autenticado com nome do usuário e botão de logout em `src/components/layout/Header.tsx`
- [ ] **3.7** Testar fluxo completo: acesso sem login redireciona para `/login`; login correto redireciona para `/`; logout limpa sessão

---

## FASE 4 — Layout e Estrutura de Navegação

- [ ] **4.1** Criar o layout raiz autenticado em `src/app/(dashboard)/layout.tsx` com Sidebar + Header
- [ ] **4.2** Criar o componente `src/components/layout/Sidebar.tsx` com links de navegação: Estoque, Movimentações, Categorias, Fornecedores, Campos Personalizados
- [ ] **4.3** Criar o componente `src/components/layout/ConfirmDialog.tsx` — modal de confirmação genérico e reutilizável (aceita `title`, `description`, `onConfirm`, `onCancel`)
- [ ] **4.4** Configurar o provider de toasts (`sonner`) no layout raiz em `src/app/layout.tsx`
- [ ] **4.5** Garantir responsividade básica do layout (sidebar colapsável em mobile)

---

## FASE 5 — CRUD de Entidades de Suporte

### Categorias
- [ ] **5.1** Criar Server Actions em `src/actions/categories.ts`: `createCategory`, `updateCategory`, `deleteCategory`, `getCategories` — todas com validação Zod
- [ ] **5.2** Criar página `src/app/(dashboard)/settings/categories/page.tsx` com listagem, formulário inline de criação e edição, e exclusão com `ConfirmDialog`
- [ ] **5.3** Na exclusão de categoria, verificar se há produtos vinculados — se sim, bloquear e exibir mensagem explicativa

### Fornecedores
- [ ] **5.4** Criar Server Actions em `src/actions/suppliers.ts`: `createSupplier`, `updateSupplier`, `deleteSupplier`, `getSuppliers`
- [ ] **5.5** Criar página `src/app/(dashboard)/settings/suppliers/page.tsx` com listagem e formulário (nome, contato, e-mail, telefone)

### Campos Personalizados
- [ ] **5.6** Criar Server Actions em `src/actions/customFields.ts`: `createCustomField`, `updateCustomField`, `deleteCustomField`, `reorderCustomFields`, `getCustomFields`
- [ ] **5.7** Criar página `src/app/(dashboard)/settings/custom-fields/page.tsx` com: listagem dos campos, formulário de criação (label, tipo, obrigatório, opções para tipo SELECT), edição inline, reordenação por drag-and-drop e exclusão com `ConfirmDialog` (alertando sobre perda de valores dos produtos)

---

## FASE 6 — Integração Cloudinary

- [ ] **6.1** Criar o arquivo `src/lib/cloudinary.ts` com configuração do SDK e funções auxiliares: `uploadImage(file)` e `deleteImage(publicId)`
- [ ] **6.2** Criar Route Handler de upload em `src/app/api/upload/route.ts` que recebe `FormData`, valida tipo e tamanho do arquivo, envia ao Cloudinary e retorna `{ url, publicId }`
- [ ] **6.3** Criar o componente `src/components/products/ImageUploader.tsx` com: drag-and-drop de múltiplas imagens, preview das imagens selecionadas, reordenação, definição de foto principal (`isPrimary`) e remoção individual com confirmação
- [ ] **6.4** Garantir que ao remover uma imagem já salva no banco, a action correspondente também chame `deleteImage(publicId)` no Cloudinary

---

## FASE 7 — CRUD de Produtos

- [ ] **7.1** Criar o componente `src/components/products/VariantManager.tsx` — tabela dinâmica para adicionar, editar e remover variantes. Cada linha representa uma combinação única de `size` + `color` + `quantity`, completamente independente das demais. Implementar validação que impede salvar duas linhas com o mesmo `size` + `color` no mesmo produto
- [ ] **7.2** Criar o componente `src/components/products/ProductForm.tsx` com todos os campos: dados básicos, galeria (ImageUploader), variantes (VariantManager) e campos personalizados dinâmicos; validação completa via `react-hook-form` + Zod
- [ ] **7.3** Criar Server Actions em `src/actions/products.ts`: `createProduct`, `updateProduct`, `deleteProduct`, `getProduct`, `getProducts`
- [ ] **7.4** Na action `createProduct`: para cada variante, registrar um `StockMovement` do tipo `IN` vinculado ao `variantId` específico, salvando `quantityBefore: 0`, `quantityAfter: quantity` e `delta: quantity`
- [ ] **7.5** Na action `updateProduct`: comparar o `quantity` anterior e o novo de cada variante; registrar um `StockMovement` do tipo `ADJUSTMENT` vinculado ao `variantId` específico, salvando `quantityBefore`, `quantityAfter` e `delta` corretos. Variantes adicionadas geram `IN`; variantes removidas geram `OUT` com `quantityAfter: 0`
- [ ] **7.6** Ao excluir uma variante individualmente, exibir `ConfirmDialog` com mensagem: "Excluir a variante [Tamanho / Cor] irá apagar seu histórico de movimentações. Confirmar?"
- [ ] **7.7** Criar página de criação `src/app/(dashboard)/products/new/page.tsx` usando `ProductForm`
- [ ] **7.8** Criar página de edição `src/app/(dashboard)/products/[id]/edit/page.tsx` com dados pré-preenchidos via `getProduct`
- [ ] **7.9** Criar página de detalhe `src/app/(dashboard)/products/[id]/page.tsx` com:
  - Galeria de imagens navegável
  - Todos os campos do produto
  - Tabela de variantes com uma linha por combinação `size` + `color`, exibindo quantidade e badge individual — sem agrupamento ou soma entre variantes
  - Campos personalizados
  - Seletor de variante para filtrar o histórico de movimentações (ver Fase 9)
- [ ] **7.10** Testar CRUD completo: criar produto com múltiplas variantes → verificar que cada variante tem quantidade independente → editar → excluir variante com confirmação → excluir produto com confirmação

---

## FASE 8 — Página de Estoque Geral

- [ ] **8.1** Criar o componente `src/components/stock/StockBadge.tsx` — recebe a `quantity` de uma única variante e renderiza o badge colorido: 🟢 > 20 / 🟡 6–19 / 🔴 ≤ 5. O componente nunca recebe uma quantidade somada de múltiplas variantes
- [ ] **8.2** Criar a função utilitária `src/lib/stockUtils.ts` com `getMostCriticalBadge(variants)` — retorna o nível de badge mais crítico entre todas as variantes de um produto (prioridade: 🔴 > 🟡 > 🟢), para uso exclusivo na listagem geral
- [ ] **8.3** Criar o componente `src/components/stock/StockTable.tsx` usando `@tanstack/react-table` com colunas: thumbnail, nome, categoria, marca, gênero, preço, badge mais crítico (com `Tooltip` do shadcn/ui explicando "Representa a variante com menor estoque"), ações (ver, editar, excluir)
- [ ] **8.4** Criar `src/components/stock/SearchBar.tsx` com input de busca e debounce de 300ms via hook `useDebounce`
- [ ] **8.5** Criar `src/hooks/useDebounce.ts`
- [ ] **8.6** Criar os filtros em `src/components/stock/StockFilters.tsx`: dropdowns para categoria, gênero, fornecedor e status do badge mais crítico (vermelho/amarelo/verde); botão de limpar filtros
- [ ] **8.7** Criar a página principal `src/app/(dashboard)/page.tsx` integrando: `SearchBar`, `StockFilters`, `StockTable` com paginação no servidor e ordenação por colunas
- [ ] **8.8** Implementar dropdown de contexto (context menu) na coluna de categoria com opções: renomear e excluir a categoria diretamente

---

## FASE 9 — Histórico de Movimentações

- [ ] **9.1** Criar Server Actions em `src/actions/movements.ts`: `getMovements` com filtros por `productId`, `variantId`, tipo e intervalo de datas
- [ ] **9.2** Criar o componente `src/components/stock/MovementTimeline.tsx` — exibe movimentações de uma variante específica em formato de timeline, mostrando: tipo (IN/OUT/ADJUSTMENT), `quantityBefore → quantityAfter`, `delta`, data e motivo
- [ ] **9.3** Criar página `src/app/(dashboard)/stock/movements/page.tsx` com tabela de todas as movimentações, filtros (produto, variante por tamanho/cor, tipo, data inicial/final) e paginação
- [ ] **9.4** Integrar o `MovementTimeline` na página de detalhe do produto (Tarefa 7.9): ao selecionar uma variante no seletor, exibir apenas as movimentações daquela variante — nunca uma timeline misturada de variantes diferentes

---

## FASE 10 — Alertas de Estoque por E-mail

- [ ] **10.1** Criar o arquivo `src/lib/resend.ts` com configuração do cliente Resend e função `sendLowStockAlert({ productName, size, color, quantity, productUrl })`
- [ ] **10.2** Criar o template de e-mail em `src/emails/LowStockAlert.tsx` contendo: nome do produto, tamanho e cor da variante afetada, quantidade atual e botão de link direto para o produto
- [ ] **10.3** Criar a lógica de throttle em `src/lib/alertThrottle.ts` — o controle é feito **por `variantId`**, usando o campo `lastAlertSentAt` do modelo `ProductVariant`. Verificar se já foi enviado alerta para aquela variante específica nas últimas 24h antes de disparar novo e-mail. Isso garante que uma variante crítica não seja silenciada pelo throttle de outra variante do mesmo produto
- [ ] **10.4** Integrar nas actions `createProduct` e `updateProduct`: após salvar, iterar **variante por variante**; para cada uma com `quantity ≤ 5`, verificar throttle por `variantId` e disparar `sendLowStockAlert` se liberado; atualizar `lastAlertSentAt` da variante após envio
- [ ] **10.5** Testar cenário completo: produto com 3 variantes → colocar variante A com quantity ≤ 5 → confirmar e-mail recebido com tamanho/cor corretos → editar novamente → confirmar que segundo e-mail da variante A NÃO é enviado dentro de 24h → colocar variante B com quantity ≤ 5 → confirmar que e-mail da variante B É enviado normalmente

---

## FASE 11 — Qualidade, Polimento e Finalização

- [ ] **11.1** Revisar todos os formulários e garantir mensagens de erro claras e localizadas em português
- [ ] **11.2** Adicionar estados de loading em todos os botões de submit e ações assíncronas (usar `useTransition` ou `isPending` das Server Actions)
- [ ] **11.3** Adicionar componentes `Skeleton` do shadcn/ui nas páginas de listagem durante carregamento
- [ ] **11.4** Garantir responsividade completa em mobile para todas as páginas
- [ ] **11.5** Revisar e garantir que TODA exclusão (produto, categoria, campo, variante, imagem) passa por `ConfirmDialog`
- [ ] **11.6** Rodar `tsc --noEmit` e corrigir todos os erros de TypeScript
- [ ] **11.7** Rodar `next build` e corrigir todos os erros de build
- [ ] **11.8** Revisar variáveis de ambiente: garantir que nenhuma chave secreta está exposta no client-side
- [ ] **11.9** Atualizar o `README.md` com: descrição do projeto, pré-requisitos, instruções de setup local, variáveis de ambiente necessárias e comando de seed

---




## Checklist Final de Validação

- [ ] Login e logout funcionando corretamente
- [ ] Rotas protegidas redirecionam para `/login` sem sessão
- [ ] CRUD completo de produtos com variantes independentes e galeria funcional
- [ ] Duas variantes com mesmo `size` + `color` no mesmo produto são bloqueadas
- [ ] Upload e deleção de imagens no Cloudinary funcionando
- [ ] Badge individual exibido corretamente por variante na página de detalhe
- [ ] Badge mais crítico exibido na listagem geral com tooltip explicativo
- [ ] Searchbar com debounce filtrando corretamente
- [ ] Filtros de categoria, gênero, fornecedor e badge funcionando
- [ ] Context menu de categoria na tabela funcional
- [ ] Campos personalizados sendo exibidos e salvos nos produtos
- [ ] `StockMovement` registrado por variante com `quantityBefore`, `quantityAfter` e `delta` corretos
- [ ] Histórico de movimentações filtrável por variante na página do produto
- [ ] Alerta de e-mail disparado por variante com `quantity ≤ 5`
- [ ] Throttle de 24h funcionando por `variantId` (não por produto)
- [ ] Todos os fluxos de exclusão passam por modal de confirmação
- [ ] Build sem erros (`next build` limpo)
- [ ] Zero erros de TypeScript (`tsc --noEmit` limpo)

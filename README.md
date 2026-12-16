# Achadinho Barato — site de ofertas com links de afiliados

Site público **Achadinho Barato** (slug `achadinho-barato`) de ofertas (Shopee, Mercado Livre, Amazon e Magalu) com painel
administrativo, histórico de preço e rastreamento de cliques.

**Tecnologia:** Next.js 15 (App Router + TypeScript) + Supabase (PostgreSQL + Auth) + Vercel.

## O que já está pronto (núcleo)

- **Banco de dados** — `supabase/schema.sql`: tabelas `profiles`, `categories`,
  `products`, `price_history` e `clicks`, com índices e Row Level Security (RLS).
- **Autenticação** — login por e-mail/senha do Supabase Auth; middleware protege
  as rotas `/admin`; só usuários com `role = 'admin'` na tabela `profiles`
  entram no painel.
- **Site público** — página inicial com busca, filtro por categoria e ordenação
  por preço, cards com preço atual, preço antigo e % de desconto; página de
  detalhe da oferta com histórico de preço.
- **Cliques** — rota `GET /api/clicks?product=<id>`: registra o clique
  (produto, referrer, user-agent) e redireciona para a URL de afiliado.
- **Painel do admin** (`/admin`) — dashboard com totais e últimos cliques,
  lista de ofertas, criar/editar/excluir oferta (ao mudar o preço atual, um
  registro é criado automaticamente no histórico) e gerenciamento de categorias.
- **Afiliados** — `src/lib/affiliates/`: **Shopee implementado** (cliente
  GraphQL assinado SHA256: busca `productOfferV2`, link curto
  `generateShortLink`, relatório `conversionReport`; sem chave roda em
  modo demo). Mercado Livre, Amazon e Magalu seguem *stub*.
- **Importador Shopee** — `/admin/importar` e `POST /api/admin/import-shopee`:
  upsert de produtos, histórico de preço e radar de queda real (≥10%).
- **Posts de achados** — `/admin/posts`: rascunhos Threads/Instagram/Facebook com
  aprovação manual (`post_drafts`); nada é postado automaticamente.
- **Cupom** — regra: sempre que tiver cupom real, ele vai no post
  (linha `🎟️ CUPOM: CODIGO` antes do link), no card e na página do
  produto (selo "🎟️ Tem cupom" + botão copiar). A API de afiliados da
  Shopee **não expõe cupom/voucher** (`productOfferV2`/`shopOfferV2`/
  `shopeeOfferV2` não têm esse campo), então o cupom é cadastrado à mão
  no admin (edição da oferta: código + nota) quando a Shopee solta —
  nunca inventar cupom. A importação não apaga cupom manual. Banco:
  rode `supabase/migration-cupom.sql` no SQL Editor.
- **Relatório** — `/admin/relatorio`: cliques do site + conversão/comissão
  Shopee. Veja `PLANO.md` para a ordem deploy → chave → importação → posts.

## 1. Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um projeto gratuito.
2. No painel do projeto, vá em **SQL Editor > New query**.
3. Cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
   Isso cria as tabelas, os índices, o RLS e 5 categorias de exemplo.
4. Em **Project Settings > API**, copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** (secreta, só no servidor) → `SUPABASE_SERVICE_ROLE_KEY`

## 2. Criar o usuário admin

1. No Supabase, vá em **Authentication > Users > Add user** e crie um usuário
   com e-mail e senha.
2. Em **SQL Editor**, rode (trocando o e-mail):
   ```sql
   insert into public.profiles (id, email, role)
   select id, email, 'admin' from auth.users where email = 'seu@email.com'
   on conflict (id) do update set role = 'admin';
   ```
3. Pronto: faça login em `/login` com esse e-mail e senha.

## 3. Rodar localmente

```bash
cp .env.example .env.local   # e preencha as 3 chaves do passo 1
npm install
npm run dev                  # abre em http://localhost:3000
```

- Site público: `http://localhost:3000`
- Painel: `http://localhost:3000/admin` (login em `/login`)

## 4. Publicar na Vercel

1. Suba este projeto para um repositório no GitHub/GitLab.
2. Em [vercel.com](https://vercel.com), clique em **Add New > Project** e
   importe o repositório.
3. Em **Environment Variables**, adicione as mesmas 3 variáveis do `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e
   `SUPABASE_SERVICE_ROLE_KEY`. Defina também `NEXT_PUBLIC_SITE_URL` com a
   URL do site na Vercel.
4. Clique em **Deploy**. A cada push no repositório, a Vercel publica de novo.

## 5. Ligar a chave Shopee

1. Portal do afiliado Shopee > **Abrir API**: copie App ID e Secret.
2. Na Vercel (Settings > Environment Variables) ou no `.env.local`, defina
   `SHOPEE_AFFILIATE_APP_ID` e `SHOPEE_AFFILIATE_SECRET`. Opcional:
   `SHOPEE_TAGGED_LINKS=1` (link curto com subIds) e `CRON_SECRET`
   (importação agendada via `POST /api/admin/import-shopee`).
3. Redeploy e teste em `/admin/importar` com uma palavra-chave
   (ex.: "camiseta"). Sem a chave, o painel mostra **modo demo**.
4. **Nunca** cole a chave em chat, print ou código — só variável de ambiente.

Se o banco foi criado antes desta versão, rode
`supabase/migration-shopee.sql` no SQL Editor (idempotente).

Teste sem chave: `node --experimental-strip-types scripts/test-mock.mjs`

## 6. Próximos passos

- Cron de importação 2–3x/dia (Vercel Cron + `CRON_SECRET`).
- Ligar Mercado Livre/Amazon/Magalu quando houver credenciais.
- Postagem automática só com aprovação explícita (hoje é rascunho manual).

## Estrutura

```
supabase/schema.sql            # tabelas, índices e RLS
src/app/page.tsx               # home pública (busca, filtro, ordenação)
src/app/produto/[slug]/page.tsx# detalhe da oferta + histórico de preço
src/app/api/clicks/route.ts    # registra clique e redireciona p/ afiliado
src/app/login/                 # login do admin (e-mail/senha)
src/app/admin/                 # dashboard, ofertas, categorias
src/lib/supabase/              # clientes browser/servidor + tipos do banco
src/lib/affiliates/            # adaptadores stub (Shopee, ML, Amazon, Magalu)
src/middleware.ts              # protege /admin para usuários logados
```

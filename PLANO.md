# Plano — Achadinho Barato: máquina de achados Shopee

Ordem combinada: **deploy → chave → importação → posts com aprovação**.
Nada é postado em rede social automaticamente sem aprovação do Hercules.

## 1. Deploy (aula BIZIVA 16/12 às 20h)

1. Criar projeto no Supabase.
2. Rodar `supabase/schema.sql` no SQL Editor (já inclui a migração Shopee:
   `external_id`, comissão/avaliação/vendas e tabela `post_drafts`).
   Se o schema antigo já foi rodado, rodar só `supabase/migration-shopee.sql`.
3. Criar usuário admin (Authentication > Users + insert em `profiles`).
4. Subir o projeto pro GitHub e importar na Vercel.
5. Variáveis na Vercel: `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `NEXT_PUBLIC_SITE_URL` (URL final do site).

## 2. Ligar a chave Shopee

1. Portal do afiliado Shopee > **Abrir API**: copiar App ID e Secret.
2. Vercel > Project > Settings > Environment Variables:
   - `SHOPEE_AFFILIATE_APP_ID` = App ID
   - `SHOPEE_AFFILIATE_SECRET` = Secret
   - (opcional) `SHOPEE_TAGGED_LINKS=1` para link curto com subIds
   - (opcional) `CRON_SECRET` para importação agendada
3. Redeploy. **Nunca** colar a chave em chat, print ou código.
4. Local: mesmas variáveis no `.env.local` (nunca commitar).

Sem a chave, tudo roda em **modo demo** (produtos fictícios inativos),
para testar o fluxo sem quebrar o site.

## 3. Importação de ofertas

- Painel: `/admin/importar` — palavra-chave + categoria + quantidade.
- API: `POST /api/admin/import-shopee` (admin logado ou
  `Authorization: Bearer $CRON_SECRET`), body
  `{ keyword, categorySlug, limit, pages, generateDrafts }`.
- A importação faz upsert por produto Shopee, atualiza preço,
  grava histórico e roda o **radar**: queda real ≥10% vs. histórico
  vira achado com prova.
- Cron sugerido (depois do deploy): Vercel Cron 2–3x/dia chamando a
  rota com palavras-chave das categorias que vendem.

## 4. Posts de achados (com aprovação)

- Importação e botão em `/admin/posts` geram **rascunhos** Threads +
  Instagram (foto, de/por, queda real, avaliação/vendidos, link
  rastreado `/api/clicks?product=<id>`).
- Status: `pendente → aprovado → postado` (ou `descartado`).
- Postar é manual/aprovado pelo Hercules. Integração de postagem
  automática só depois, se ele pedir.

## 5. Relatório

- `/admin/relatorio`: cliques do site (total, 30 dias, ranking) +
  conversão/comissão da Shopee (`conversionReport`, 30 dias) quando
  a chave estiver ligada.

## Testar sem chave

```bash
node --experimental-strip-types scripts/test-mock.mjs
npm run build
```

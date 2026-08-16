# Backend — Dashboard Cakto

Backend de referência que fala com a API oficial da Cakto pelo servidor, para o
dashboard (`dashboard-cakto.jsx`) nunca precisar guardar `client_secret` no navegador.

Baseado na documentação oficial: https://docs.cakto.com.br/

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha as credenciais
npm start
```

## Deploy

Funciona em qualquer host Node (Railway, Render, Fly.io, VPS). Depois do deploy:

1. Configure as variáveis do `.env.example` no host escolhido.
2. Copie a URL pública gerada (ex: `https://seu-projeto.up.railway.app`).
3. No painel da Cakto, crie o webhook apontando para `{URL}/webhooks/cakto`,
   selecione os eventos de compra e associe ao seu produto. Guarde o `secret`
   retornado em `CAKTO_WEBHOOK_SECRET`.
4. No dashboard, vá em **Cakto → Integração** e cole a URL pública no campo
   "URL do seu backend".

## Rotas

- `GET /api/health` — verifica se as credenciais estão válidas.
- `GET /api/orders?start=&end=` — pedidos no período (proxy de `/public_api/orders/`).
- `GET /api/customers` — clientes pagantes.
- `GET /api/products` — produtos da conta.
- `GET /api/summary?start=&end=` — agregação pronta para os cards do dashboard.
- `POST /webhooks/cakto` — recebe eventos em tempo real; valida pelo campo
  `secret` do corpo (a Cakto não usa HMAC) e é idempotente por `event:data.id`.

## O que falta para produção

- Trocar o `Set` em memória do webhook por uma tabela (Postgres/Redis) — hoje
  ele zera a cada restart do processo.
- Persistir os pedidos sincronizados em um banco em vez de reconsultar a API
  da Cakto a cada request em `/api/summary`.
- Autenticação no próprio dashboard — hoje qualquer pessoa com a URL do
  backend consegue chamar `/api/summary`.

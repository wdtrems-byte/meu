// server.js — Backend de referência para integração oficial com a API da Cakto
// Endpoints e formatos consultados em https://docs.cakto.com.br/ (ago/2026)
//
// Por que existe: client_secret nunca pode ficar no navegador. Este servidor
// guarda as credenciais em variáveis de ambiente, autentica na Cakto e expõe
// só o necessário para o dashboard (dashboard-cakto.jsx) consumir.

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const { CAKTO_CLIENT_ID, CAKTO_CLIENT_SECRET, CAKTO_WEBHOOK_SECRET, PORT = 3000 } = process.env;
const CAKTO_BASE = 'https://api.cakto.com.br';

/* ---------------- Autenticação (client_id + client_secret -> access_token) ---------------- */

let tokenCache = { accessToken: null, expiresAt: 0 };

async function getAccessToken() {
  if (tokenCache.accessToken && Date.now() < tokenCache.expiresAt - 30_000) {
    return tokenCache.accessToken;
  }
  if (!CAKTO_CLIENT_ID || !CAKTO_CLIENT_SECRET) {
    throw new Error('CAKTO_CLIENT_ID / CAKTO_CLIENT_SECRET não configurados no .env');
  }
  const res = await fetch(`${CAKTO_BASE}/public_api/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CAKTO_CLIENT_ID, client_secret: CAKTO_CLIENT_SECRET }),
  });
  if (!res.ok) throw new Error(`Falha ao autenticar na Cakto: ${res.status}`);
  const data = await res.json();
  tokenCache = { accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return tokenCache.accessToken;
}

async function caktoGet(path, params = {}) {
  const token = await getAccessToken();
  const url = new URL(`${CAKTO_BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v); });
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Cakto API ${path} -> ${res.status}`);
  return res.json();
}

/* ---------------- Rotas consumidas pelo dashboard ---------------- */

app.get('/api/health', async (req, res) => {
  try {
    await getAccessToken();
    res.json({ status: 'ok' });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

// Pedidos no período (proxy paginado de /public_api/orders/)
app.get('/api/orders', async (req, res) => {
  try {
    const { start, end, status, product, page = 1, limit = 50 } = req.query;
    const data = await caktoGet('/public_api/orders/', {
      createdAt__gte: start, createdAt__lte: end, status, product, page, limit, ordering: '-createdAt',
    });
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/customers', async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    res.json(await caktoGet('/public_api/customers/', { search, page, limit }));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/products', async (req, res) => {
  try {
    res.json(await caktoGet('/public_api/products/', { page: req.query.page || 1 }));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Resumo agregado para os cards do dashboard (faturamento, receita líquida, ticket médio...)
// Pagina todos os pedidos do período informado e calcula os totais no servidor.
app.get('/api/summary', async (req, res) => {
  try {
    const { start, end } = req.query;
    let page = 1;
    let all = [];
    while (true) {
      const data = await caktoGet('/public_api/orders/', { createdAt__gte: start, createdAt__lte: end, page, limit: 100 });
      all = all.concat(data.results || []);
      if (!data.next) break;
      page += 1;
      if (page > 50) break; // trava de segurança para contas muito grandes
    }

    const paid = all.filter(o => o.status === 'paid');
    const refunded = all.filter(o => ['refunded', 'refund_requested', 'partially_paid'].includes(o.status));
    const sumAmt = arr => arr.reduce((a, o) => a + Number(o.amount || 0), 0);
    const grossRevenue = sumAmt(paid);
    const fees = paid.reduce((a, o) => a + Number(o.fees || 0), 0);
    const refundsTotal = sumAmt(refunded);
    const netRevenue = grossRevenue - fees - refundsTotal;

    res.json({
      period: { start, end },
      salesCount: paid.length,
      grossRevenue,
      fees,
      refundsTotal,
      netRevenue,
      ticket: paid.length ? netRevenue / paid.length : 0,
      ordersSynced: all.length,
      lastOrderAt: all[0] ? all[0].createdAt : null,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

/* ---------------- Webhook: eventos em tempo real da Cakto ----------------
   Formato oficial: POST { secret, event, data }. A Cakto NÃO assina com HMAC —
   a validação é comparar o campo "secret" do corpo com o que você guardou ao
   criar o webhook. Guia oficial: https://docs.cakto.com.br/conceitos/webhooks
   A Cakto espera 2xx em até 8s e reenvia até 5x em caso de falha — por isso
   respondemos antes de processar. */

const processedEventIds = new Set(); // troque por Redis/Postgres em produção — hoje zera a cada restart

app.post('/webhooks/cakto', (req, res) => {
  const { secret, event, data } = req.body || {};

  if (!CAKTO_WEBHOOK_SECRET || secret !== CAKTO_WEBHOOK_SECRET) {
    return res.status(401).send('unauthorized');
  }

  const dedupeKey = `${event}:${data && data.id}`;
  if (processedEventIds.has(dedupeKey)) {
    return res.status(200).send('ok (duplicado, ignorado)');
  }
  processedEventIds.add(dedupeKey);

  res.status(200).send('ok');

  switch (event) {
    case 'purchase_approved':
      console.log('Venda aprovada:', data.refId, data.amount);
      // TODO: persistir no seu banco de dados
      break;
    case 'refund':
    case 'purchase_refused':
    case 'chargeback':
    case 'subscription_canceled':
      console.log(event, data.refId);
      break;
    default:
      console.log('Evento recebido:', event);
  }
});

app.listen(PORT, () => console.log(`Backend Cakto rodando na porta ${PORT}`));

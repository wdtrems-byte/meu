import React, { useState, useEffect, useMemo, useContext, createContext } from 'react';
import {
  Home, ShoppingCart, Package, Users, Wallet, Target, FileText, Bell, Link2, Settings,
  Sun, Moon, Menu, ChevronLeft, ChevronDown, Search, Download, Plus, Trash2,
  CheckCircle2, AlertTriangle, RefreshCw, ArrowUpRight, ArrowDownRight, ArrowUpCircle,
  ArrowDownCircle, TrendingUp, Sparkles, ExternalLink, Zap, Calendar, Loader2, Inbox,
  Receipt, Percent,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import * as XLSX from 'xlsx';

/* ============================== THEME ============================== */

const THEME = {
  dark: {
    bg: '#0a0d18',
    bgRadial: 'radial-gradient(1200px circle at 8% -10%, rgba(79,125,251,0.12), transparent 42%), radial-gradient(1000px circle at 92% 0%, rgba(144,97,249,0.10), transparent 42%)',
    sidebar: '#0b0e1a',
    headerBg: 'rgba(10,13,24,0.78)',
    card: '#12162a',
    cardBorder: 'rgba(255,255,255,0.07)',
    cardShadow: '0 1px 0 rgba(255,255,255,0.03) inset, 0 10px 30px -14px rgba(0,0,0,0.55)',
    popShadow: '0 10px 40px -10px rgba(0,0,0,0.6)',
    track: 'rgba(255,255,255,0.06)',
    gridLine: 'rgba(255,255,255,0.06)',
    text: '#f2f4fa',
    textSecondary: '#8d94ac',
    textMuted: '#5c6280',
    accent: '#4f7dfb',
    accentSoft: 'rgba(79,125,251,0.14)',
    accentGrad: 'linear-gradient(135deg,#4f7dfb,#9061f9)',
    violet: '#9061f9',
    violet2: '#c084fc',
    positive: '#34d399',
    negative: '#f87171',
    warning: '#fb923c',
    skeleton1: 'rgba(255,255,255,0.05)',
    skeleton2: 'rgba(255,255,255,0.11)',
  },
  light: {
    bg: '#f3f5fb',
    bgRadial: 'radial-gradient(1200px circle at 8% -10%, rgba(59,102,245,0.07), transparent 42%), radial-gradient(1000px circle at 92% 0%, rgba(131,71,240,0.06), transparent 42%)',
    sidebar: '#ffffff',
    headerBg: 'rgba(243,245,251,0.82)',
    card: '#ffffff',
    cardBorder: 'rgba(15,23,42,0.08)',
    cardShadow: '0 1px 0 rgba(255,255,255,0.6) inset, 0 10px 30px -16px rgba(15,23,42,0.18)',
    popShadow: '0 10px 40px -10px rgba(15,23,42,0.2)',
    track: 'rgba(15,23,42,0.06)',
    gridLine: 'rgba(15,23,42,0.07)',
    text: '#0f1420',
    textSecondary: '#5b6280',
    textMuted: '#94a1b9',
    accent: '#3b66f5',
    accentSoft: 'rgba(59,102,245,0.10)',
    accentGrad: 'linear-gradient(135deg,#3b66f5,#8347f0)',
    violet: '#8347f0',
    violet2: '#a855f7',
    positive: '#16a34a',
    negative: '#dc2626',
    warning: '#ea580c',
    skeleton1: 'rgba(15,23,42,0.05)',
    skeleton2: 'rgba(15,23,42,0.10)',
  },
};

function cardSx(c) {
  return { background: c.card, border: `1px solid ${c.cardBorder}`, borderRadius: '1rem', boxShadow: c.cardShadow };
}

/* ============================== HELPERS ============================== */

const money = v => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => (v || 0).toLocaleString('pt-BR');
const sum = arr => arr.reduce((a, b) => a + b, 0);
function pct(cur, prev) {
  if (!prev) return cur > 0 ? 100 : 0;
  return ((cur - prev) / Math.abs(prev)) * 100;
}
function fmtDateTime(d) {
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) + ' \u2022 ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const STATUS_MAP = {
  paid: { label: 'Aprovada', color: 'positive', group: 'aprovada' },
  authorized: { label: 'Autorizada', color: 'info', group: 'processando' },
  processing: { label: 'Processando', color: 'info', group: 'processando' },
  retrying: { label: 'Nova tentativa', color: 'info', group: 'processando' },
  waiting_payment: { label: 'Aguardando pagamento', color: 'warning', group: 'pendente' },
  scheduled: { label: 'Agendada', color: 'warning', group: 'pendente' },
  refused: { label: 'Recusada', color: 'negative', group: 'cancelada' },
  blocked: { label: 'Bloqueada', color: 'negative', group: 'cancelada' },
  canceled: { label: 'Cancelada', color: 'negative', group: 'cancelada' },
  refund_requested: { label: 'Reembolso solicitado', color: 'orange', group: 'reembolsada' },
  refunded: { label: 'Reembolsada', color: 'orange', group: 'reembolsada' },
  partially_paid: { label: 'Parcialmente paga', color: 'orange', group: 'reembolsada' },
  chargedback: { label: 'Chargeback', color: 'negative', group: 'falha' },
  in_protest: { label: 'Em protesto', color: 'negative', group: 'falha' },
  prechargeback: { label: 'Pr\u00e9-chargeback', color: 'negative', group: 'falha' },
  MED: { label: 'MED', color: 'negative', group: 'falha' },
};
const PAYMENT_LABELS = { pix: 'Pix', credit_card: 'Cart\u00e3o de cr\u00e9dito', boleto: 'Boleto', picpay: 'PicPay' };
const WEEKDAY_FULL = { Seg: 'segunda-feira', Ter: 'ter\u00e7a-feira', Qua: 'quarta-feira', Qui: 'quinta-feira', Sex: 'sexta-feira', S\u00e1b: 's\u00e1bado', Dom: 'domingo' };

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'vendas', label: 'Vendas', icon: ShoppingCart },
  { id: 'produtos', label: 'Produtos', icon: Package },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'financeiro', label: 'Financeiro', icon: Wallet },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'relatorios', label: 'Relat\u00f3rios', icon: FileText },
  { id: 'alertas', label: 'Alertas', icon: Bell },
  { id: 'integracao', label: 'Cakto', icon: Link2 },
  { id: 'config', label: 'Configura\u00e7\u00f5es', icon: Settings },
];
const PAGE_TITLES = {
  dashboard: 'Dashboard', vendas: 'Vendas', produtos: 'Produtos', clientes: 'Clientes',
  financeiro: 'Financeiro', metas: 'Metas', relatorios: 'Relat\u00f3rios', alertas: 'Alertas',
  integracao: 'Integra\u00e7\u00e3o Cakto', config: 'Configura\u00e7\u00f5es',
};

/* ============================== DADOS DE DEMONSTRA\u00c7\u00c3O ==============================
   Gerados de forma determin\u00edstica (sem Math.random) para simular uma opera\u00e7\u00e3o real.
   S\u00f3 aparecem em tela quando o modo demonstra\u00e7\u00e3o est\u00e1 ativo — nunca s\u00e3o
   confundidos com dados reais sincronizados da Cakto. */

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453123;
  return x - Math.floor(x);
}

const DEMO_PRODUCTS = [
  { id: 'prod_1', name: 'Curso Completo XPTO', price: 97 },
  { id: 'prod_2', name: 'Mentoria Avan\u00e7ada', price: 297 },
  { id: 'prod_3', name: 'E-book Estrat\u00e9gico', price: 37 },
];
const PAYMENT_METHODS = ['pix', 'credit_card', 'boleto', 'picpay'];
const UTM_SOURCES = ['instagram', 'google', 'youtube', 'direto', 'email'];
const STATUS_POOL = [
  ...Array(72).fill('paid'),
  ...Array(9).fill('waiting_payment'),
  ...Array(7).fill('refunded'),
  ...Array(5).fill('refused'),
  ...Array(3).fill('processing'),
  ...Array(2).fill('canceled'),
  ...Array(2).fill('chargedback'),
];
const DEMO_CUSTOMERS = [
  { name: 'Ana Beatriz Costa', email: 'ana.costa@example.com' },
  { name: 'Bruno Ferreira Lima', email: 'bruno.lima@example.com' },
  { name: 'Carla Mendes Silva', email: 'carla.silva@example.com' },
  { name: 'Diego Santos Rocha', email: 'diego.rocha@example.com' },
  { name: 'Elisa Martins Alves', email: 'elisa.alves@example.com' },
  { name: 'Felipe Ramos Souza', email: 'felipe.souza@example.com' },
  { name: 'Gabriela Nunes Dias', email: 'gabriela.dias@example.com' },
  { name: 'Henrique Alves Melo', email: 'henrique.melo@example.com' },
];

function genRefId(i) {
  const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXY23456789';
  let out = '';
  for (let k = 0; k < 7; k++) out += chars[Math.floor(seededRand(i * 13 + k * 3 + 1) * chars.length)];
  return out;
}

function genDemoOrders(count, daysBack) {
  const orders = [];
  for (let i = 0; i < count; i++) {
    const s1 = seededRand(i * 1.1 + 1), s2 = seededRand(i * 2.3 + 7), s3 = seededRand(i * 3.7 + 13),
      s4 = seededRand(i * 4.9 + 19), s5 = seededRand(i * 5.3 + 23), s6 = seededRand(i * 6.1 + 29),
      s7 = seededRand(i * 7.7 + 31), s8 = seededRand(i * 8.3 + 37);
    const dayOffset = Math.floor(s1 * s1 * daysBack); // tend\u00eancia de crescimento: mais pedidos recentes
    const hour = 8 + Math.floor(s3 * 15);
    const minute = Math.floor(s4 * 60);
    const createdAt = new Date(2026, 7, 16 - dayOffset, hour, minute);
    const product = DEMO_PRODUCTS[Math.floor(s2 * DEMO_PRODUCTS.length)];
    const status = STATUS_POOL[Math.floor(s5 * STATUS_POOL.length)];
    const customer = DEMO_CUSTOMERS[Math.floor(s6 * DEMO_CUSTOMERS.length)];
    const paymentMethod = PAYMENT_METHODS[Math.floor(s7 * PAYMENT_METHODS.length)];
    const amount = product.price;
    const fees = +(amount * (paymentMethod === 'credit_card' ? 0.089 : 0.039)).toFixed(2);
    orders.push({
      id: `ord_${(1000 + i).toString(36)}`,
      refId: genRefId(i),
      status,
      product,
      paymentMethod,
      amount,
      fees,
      customer,
      createdAt,
      utm_source: UTM_SOURCES[Math.floor(s8 * UTM_SOURCES.length)],
    });
  }
  return orders.sort((a, b) => b.createdAt - a.createdAt);
}
const DEMO_ORDERS = genDemoOrders(140, 60);

const DEFAULT_ALERTS = [
  { id: 'a1', emoji: '\ud83d\udfe2', title: 'Nova venda aprovada \u2014 Curso Completo XPTO (R$ 97,00)', time: 'h\u00e1 12 min', read: false },
  { id: 'a2', emoji: '\ud83d\udfe1', title: 'Pagamento pendente \u2014 Mentoria Avan\u00e7ada (Pix aguardando)', time: 'h\u00e1 48 min', read: false },
  { id: 'a3', emoji: '\ud83c\udfaf', title: 'Voc\u00ea atingiu 75% da meta mensal de faturamento', time: 'h\u00e1 3 h', read: false },
  { id: 'a4', emoji: '\ud83d\udfe0', title: 'Reembolso identificado \u2014 E-book Estrat\u00e9gico (R$ 37,00)', time: 'ontem', read: true },
  { id: 'a5', emoji: '\ud83d\udd34', title: 'Venda cancelada \u2014 pagamento recusado pela operadora', time: 'ontem', read: true },
  { id: 'a6', emoji: '\ud83d\udcc8', title: 'Meta pr\u00f3xima de ser atingida \u2014 faltam R$ 2.500', time: 'h\u00e1 2 dias', read: true },
  { id: 'a7', emoji: '\ud83d\udd17', title: 'Integra\u00e7\u00e3o Cakto sincronizada com sucesso', time: 'h\u00e1 3 dias', read: true },
];

/* ============================== PER\u00cdODO E AGREGA\u00c7\u00d5ES ============================== */

function getPeriodRange(period) {
  const today = new Date(2026, 7, 16, 23, 59, 59);
  switch (period) {
    case 'today': return [new Date(2026, 7, 16, 0, 0, 0), today];
    case 'yesterday': return [new Date(2026, 7, 15, 0, 0, 0), new Date(2026, 7, 15, 23, 59, 59)];
    case '7d': return [new Date(2026, 7, 9, 0, 0, 0), today];
    case '30d': return [new Date(2026, 6, 17, 0, 0, 0), today];
    case 'month': return [new Date(2026, 7, 1, 0, 0, 0), today];
    case 'lastMonth': return [new Date(2026, 6, 1, 0, 0, 0), new Date(2026, 6, 31, 23, 59, 59)];
    case 'year': return [new Date(2026, 0, 1, 0, 0, 0), today];
    default: return [new Date(2026, 6, 17, 0, 0, 0), today];
  }
}
function getPreviousPeriodRange(range) {
  const [start, end] = range;
  const dur = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime() - 1000);
  const prevStart = new Date(prevEnd.getTime() - dur);
  return [prevStart, prevEnd];
}
function filterByRange(orders, range) {
  const [start, end] = range;
  return orders.filter(o => o.createdAt >= start && o.createdAt <= end);
}
function computeKPIs(orders) {
  const paid = orders.filter(o => o.status === 'paid');
  const refunded = orders.filter(o => ['refunded', 'refund_requested', 'partially_paid'].includes(o.status));
  const grossRevenue = sum(paid.map(o => o.amount));
  const fees = sum(paid.map(o => o.fees));
  const refundsTotal = sum(refunded.map(o => o.amount));
  const netRevenue = grossRevenue - fees - refundsTotal;
  const salesCount = paid.length;
  const ticket = salesCount ? netRevenue / salesCount : 0;
  return { grossRevenue, fees, refundsTotal, netRevenue, salesCount, ticket, profit: netRevenue };
}
function computeTopProducts(orders) {
  const map = {};
  orders.filter(o => o.status === 'paid').forEach(o => {
    if (!map[o.product.id]) map[o.product.id] = { ...o.product, count: 0, revenue: 0 };
    map[o.product.id].count += 1;
    map[o.product.id].revenue += o.amount;
  });
  return Object.values(map).sort((a, b) => b.revenue - a.revenue);
}
function computePaymentDistribution(orders) {
  const paid = orders.filter(o => o.status === 'paid');
  const map = {};
  paid.forEach(o => { map[o.paymentMethod] = (map[o.paymentMethod] || 0) + 1; });
  const total = paid.length || 1;
  return Object.entries(map).map(([k, v]) => ({ method: k, count: v, pct: (v / total) * 100 }));
}
function computeWeekday(orders) {
  const labels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'S\u00e1b'];
  const buckets = labels.map(l => ({ day: l, vendas: 0, faturamento: 0 }));
  orders.filter(o => o.status === 'paid').forEach(o => {
    const dow = o.createdAt.getDay();
    buckets[dow].vendas += 1;
    buckets[dow].faturamento += o.amount;
  });
  return [...buckets.slice(1), buckets[0]];
}
function computeHourly(orders) {
  const buckets = Array.from({ length: 24 }, (_, h) => ({ hour: h, vendas: 0 }));
  orders.filter(o => o.status === 'paid').forEach(o => { buckets[o.createdAt.getHours()].vendas += 1; });
  return buckets;
}
function computeDailySeries(orders, start, end) {
  const days = [];
  let cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  while (cur <= last) {
    days.push(new Date(cur));
    cur = new Date(cur.getTime() + 86400000);
  }
  return days.map(d => {
    const dayOrders = orders.filter(o => o.status === 'paid' && sameDay(o.createdAt, d));
    return {
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
      vendas: dayOrders.length,
      faturamento: sum(dayOrders.map(o => o.amount)),
      receitaLiquida: sum(dayOrders.map(o => o.amount - o.fees)),
    };
  });
}
function sparklineFrom(series, key) { return series.slice(-14).map(d => ({ v: d[key] })); }

function buildInsights({ kpis, prevKpis, weekday, goals }) {
  const out = [];
  if (kpis.salesCount > 0) {
    const growth = pct(kpis.netRevenue, prevKpis.netRevenue);
    out.push({ emoji: growth >= 0 ? '\ud83d\udcc8' : '\ud83d\udcc9', text: `Suas vendas ${growth >= 0 ? 'cresceram' : 'ca\u00edram'} ${Math.abs(growth).toFixed(0)}% em rela\u00e7\u00e3o ao per\u00edodo anterior.` });
    const best = [...weekday].sort((a, b) => b.faturamento - a.faturamento)[0];
    if (best && best.faturamento > 0) out.push({ emoji: '\ud83c\udfc6', text: `Seu melhor dia de vendas foi ${WEEKDAY_FULL[best.day]}.` });
    const ticketGrowth = pct(kpis.ticket, prevKpis.ticket);
    if (isFinite(ticketGrowth) && Math.abs(ticketGrowth) > 1) out.push({ emoji: '\ud83d\udcb0', text: `Seu ticket m\u00e9dio ${ticketGrowth >= 0 ? 'aumentou' : 'diminuiu'} ${Math.abs(ticketGrowth).toFixed(0)}%.` });
    if (goals.monthly > 0) {
      const gp = (kpis.grossRevenue / goals.monthly) * 100;
      out.push(gp < 100
        ? { emoji: '\ud83c\udfaf', text: `Voc\u00ea est\u00e1 a ${(100 - gp).toFixed(0)}% de atingir sua meta mensal.` }
        : { emoji: '\ud83c\udfaf', text: 'Voc\u00ea j\u00e1 atingiu sua meta mensal \u2014 parab\u00e9ns!' });
    }
  } else {
    out.push({ emoji: '\u2139\ufe0f', text: 'Ainda n\u00e3o h\u00e1 vendas suficientes neste per\u00edodo para gerar insights.' });
  }
  return out;
}

function orderToRow(o) {
  return {
    Data: o.createdAt.toLocaleString('pt-BR'),
    ID: o.refId,
    Cliente: o.customer.name,
    Email: o.customer.email,
    Produto: o.product.name,
    ValorBruto: o.amount,
    Taxas: o.fees,
    ValorLiquido: +(o.amount - o.fees).toFixed(2),
    Pagamento: PAYMENT_LABELS[o.paymentMethod],
    Status: STATUS_MAP[o.status] ? STATUS_MAP[o.status].label : o.status,
    Origem: o.utm_source,
  };
}
function buildCustomerRows(orders) {
  const map = {};
  orders.filter(o => o.status === 'paid').forEach(o => {
    const k = o.customer.email;
    if (!map[k]) map[k] = { Nome: o.customer.name, Email: k, Compras: 0, Total: 0 };
    map[k].Compras += 1;
    map[k].Total += o.amount;
  });
  return Object.values(map);
}
function exportCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => `"${String(r[h]).replace(/"/g, '""')}"`).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function exportXLSX(filename, rows) {
  if (!rows.length) return;
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Dados');
  XLSX.writeFile(wb, filename);
}

/* ============================== CONTEXTO ============================== */

const ThemeCtx = createContext(null);
function useTheme() { return useContext(ThemeCtx); }

function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
      *{box-sizing:border-box;}
      ::-webkit-scrollbar{width:8px;height:8px;}
      ::-webkit-scrollbar-thumb{background:rgba(128,128,128,0.35);border-radius:8px;}
      ::-webkit-scrollbar-track{background:transparent;}
      @keyframes shimmer{0%{background-position:-450px 0;}100%{background-position:450px 0;}}
      @keyframes fadeInUp{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}
      .fade-in{animation:fadeInUp .35s ease both;}
      .mono-num{font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;}
      input,select{font-family:inherit;}
      input:focus,select:focus,button:focus{outline:none;}
    `}</style>
  );
}

/* ============================== UI GEN\u00c9RICOS ============================== */

function Skel({ className }) {
  const { c } = useTheme();
  return <div className={className} style={{ background: `linear-gradient(90deg, ${c.skeleton1} 25%, ${c.skeleton2} 37%, ${c.skeleton1} 63%)`, backgroundSize: '450px 100%', animation: 'shimmer 1.4s ease infinite', borderRadius: '1rem' }} />;
}
function DashboardSkeleton() {
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <Skel className="h-8 w-56" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skel key={i} className="h-32" />)}</div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2"><Skel className="h-72" /></div>
        <Skel className="h-72" />
      </div>
    </div>
  );
}
function EmptyState({ icon: Icon = Inbox, title, subtitle, actionLabel, onAction }) {
  const { c } = useTheme();
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 rounded-2xl" style={{ border: `1px dashed ${c.cardBorder}` }}>
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: c.accentSoft }}>
        <Icon size={24} style={{ color: c.accent }} />
      </div>
      <h3 className="font-semibold text-lg mb-1" style={{ color: c.text }}>{title}</h3>
      <p className="text-sm max-w-sm mb-5" style={{ color: c.textSecondary }}>{subtitle}</p>
      {actionLabel && (
        <button onClick={onAction} className="px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: c.accentGrad, color: '#fff' }}>{actionLabel}</button>
      )}
    </div>
  );
}
function StatCard({ icon: Icon, label, value, delta, accent, sparkline }) {
  const { c } = useTheme();
  const hasDelta = typeof delta === 'number' && isFinite(delta);
  const positive = delta >= 0;
  return (
    <div className="rounded-2xl p-4 sm:p-5 flex flex-col gap-3" style={cardSx(c)}>
      <div className="flex items-center justify-between">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: accent + '20' }}>
          <Icon size={18} style={{ color: accent }} />
        </div>
        {hasDelta && (
          <span className="text-xs font-semibold flex items-center gap-0.5" style={{ color: positive ? c.positive : c.negative }}>
            {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-xs sm:text-sm" style={{ color: c.textSecondary }}>{label}</p>
        <p className="text-xl sm:text-2xl font-bold mono-num mt-1" style={{ color: c.text, fontFamily: "'Space Grotesk',sans-serif" }}>{value}</p>
        {hasDelta && <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>vs. per\u00edodo anterior</p>}
      </div>
      {sparkline && sparkline.length > 1 && (
        <div className="h-9 -mx-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparkline}><Line type="monotone" dataKey="v" stroke={accent} strokeWidth={2} dot={false} /></LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
function MiniStat({ label, value, icon: Icon }) {
  const { c } = useTheme();
  return (
    <div className="rounded-2xl p-4 flex items-center gap-3" style={cardSx(c)}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: c.track }}><Icon size={16} style={{ color: c.textSecondary }} /></div>
      <div className="min-w-0"><p className="text-xs truncate" style={{ color: c.textMuted }}>{label}</p><p className="text-base font-bold mono-num truncate" style={{ color: c.text }}>{value}</p></div>
    </div>
  );
}
function FlowRow({ label, value, color, icon: Icon, bold }) {
  const { c } = useTheme();
  return (
    <div className="flex items-center justify-between py-2">
      <span className="flex items-center gap-2 text-sm" style={{ color: c.textSecondary }}><Icon size={15} style={{ color }} />{label}</span>
      <span className={`mono-num ${bold ? 'text-lg font-bold' : 'font-semibold'}`} style={{ color: bold ? c.text : color }}>{money(value)}</span>
    </div>
  );
}
function ProgressBar({ value, max, color }) {
  const { c } = useTheme();
  const p = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: c.track }}>
      <div className="h-full rounded-full" style={{ width: `${p}%`, background: color || c.accentGrad, transition: 'width .6s ease' }} />
    </div>
  );
}
function GoalRow({ label, value, target, money: isMoney }) {
  const { c } = useTheme();
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex justify-between text-xs mb-1">
        <span style={{ color: c.textSecondary }}>{label}</span>
        <span className="mono-num font-semibold" style={{ color: c.text }}>{isMoney ? money(value) : num(value)} / {isMoney ? money(target) : num(target)}</span>
      </div>
      <ProgressBar value={value} max={target} />
    </div>
  );
}
function StatusBadge({ status }) {
  const { c } = useTheme();
  const meta = STATUS_MAP[status] || { label: status, color: 'default' };
  const colorMap = { positive: c.positive, negative: c.negative, warning: c.warning, info: c.accent, orange: c.warning, default: c.textMuted };
  const col = colorMap[meta.color] || c.textMuted;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap" style={{ background: col + '1c', color: col }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: col }} />{meta.label}
    </span>
  );
}
function StatusDot({ status }) {
  const { c } = useTheme();
  const meta = STATUS_MAP[status] || { color: 'default' };
  const colorMap = { positive: c.positive, negative: c.negative, warning: c.warning, info: c.accent, orange: c.warning, default: c.textMuted };
  return <span className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: colorMap[meta.color] || c.textMuted }} />;
}
function ChartTooltip({ active, payload, label }) {
  const { c } = useTheme();
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: c.card, border: `1px solid ${c.cardBorder}`, boxShadow: c.popShadow }}>
      <p className="font-semibold mb-1" style={{ color: c.text }}>{label}</p>
      <p style={{ color: c.textSecondary }}>Vendas: <span className="font-semibold mono-num" style={{ color: c.text }}>{d.vendas}</span></p>
      <p style={{ color: c.textSecondary }}>Faturamento: <span className="font-semibold mono-num" style={{ color: c.text }}>{money(d.faturamento)}</span></p>
      <p style={{ color: c.textSecondary }}>Receita l\u00edquida: <span className="font-semibold mono-num" style={{ color: c.text }}>{money(d.receitaLiquida)}</span></p>
    </div>
  );
}
function SimpleTooltip({ active, payload, label }) {
  const { c } = useTheme();
  if (!active || !payload || !payload.length) return null;
  return <div className="rounded-lg px-2.5 py-1.5 text-xs font-semibold" style={{ background: c.card, border: `1px solid ${c.cardBorder}`, color: c.text }}>{label}: {payload[0].value}</div>;
}
function ToggleSwitch({ checked, onChange }) {
  const { c } = useTheme();
  return (
    <button onClick={() => onChange(!checked)} className="w-11 h-6 rounded-full relative shrink-0" style={{ background: checked ? c.accentGrad : c.track, transition: 'background .2s ease' }}>
      <span className="absolute top-0.5 w-5 h-5 rounded-full" style={{ left: checked ? '22px' : '2px', background: '#fff', transition: 'left .2s ease' }} />
    </button>
  );
}
function DemoToggle() {
  const { c, demoMode, setDemoMode } = useTheme();
  return (
    <button onClick={() => setDemoMode(!demoMode)} className="h-9 px-3 rounded-xl hidden sm:flex items-center gap-2 text-xs font-semibold"
      style={{ background: demoMode ? c.warning + '22' : c.card, border: `1px solid ${demoMode ? c.warning + '55' : c.cardBorder}`, color: demoMode ? c.warning : c.textSecondary }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: demoMode ? c.warning : c.textMuted }} />
      {demoMode ? 'Modo demonstra\u00e7\u00e3o' : 'Dados reais'}
    </button>
  );
}
function PeriodPicker({ period, setPeriod }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const options = [
    { id: 'today', label: 'Hoje' }, { id: 'yesterday', label: 'Ontem' }, { id: '7d', label: '\u00daltimos 7 dias' },
    { id: '30d', label: '\u00daltimos 30 dias' }, { id: 'month', label: 'Este m\u00eas' }, { id: 'lastMonth', label: 'M\u00eas anterior' },
    { id: 'year', label: 'Este ano' },
  ];
  const current = (options.find(o => o.id === period) || {}).label || 'Per\u00edodo';
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="h-9 px-3 rounded-xl flex items-center gap-2 text-sm font-medium" style={{ background: c.card, border: `1px solid ${c.cardBorder}`, color: c.text }}>
        <Calendar size={14} /><span className="hidden sm:inline">{current}</span><ChevronDown size={14} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-48 rounded-xl overflow-hidden z-50 py-1" style={{ background: c.card, border: `1px solid ${c.cardBorder}`, boxShadow: c.popShadow }}>
            {options.map(o => (
              <button key={o.id} onClick={() => { setPeriod(o.id); setOpen(false); }} className="w-full text-left px-3 py-2 text-sm"
                style={{ color: o.id === period ? c.accent : c.text, background: o.id === period ? c.accentSoft : 'transparent' }}>{o.label}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function MiniInfo({ label, value }) {
  const { c } = useTheme();
  return <div className="rounded-xl p-3" style={{ background: c.track }}><p className="text-xs" style={{ color: c.textMuted }}>{label}</p><p className="text-sm font-semibold mono-num mt-0.5 truncate" style={{ color: c.text }}>{value}</p></div>;
}
function RankCard({ emoji, label, name, sub }) {
  const { c } = useTheme();
  return (
    <div className="rounded-2xl p-5 flex items-center gap-3" style={cardSx(c)}>
      <span className="text-2xl">{emoji}</span>
      <div className="min-w-0">
        <p className="text-xs" style={{ color: c.textMuted }}>{label}</p>
        <p className="font-semibold truncate" style={{ color: c.text }}>{name || '\u2014'}</p>
        <p className="text-xs" style={{ color: c.textSecondary }}>{sub}</p>
      </div>
    </div>
  );
}
function LineItem({ label, value, bold, negative }) {
  const { c } = useTheme();
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={bold ? 'font-semibold' : 'text-sm'} style={{ color: bold ? c.text : c.textSecondary }}>{label}</span>
      <span className={`mono-num ${bold ? 'font-bold text-lg' : 'text-sm font-medium'}`} style={{ color: negative ? c.negative : c.text }}>{value < 0 ? '- ' : ''}{money(Math.abs(value))}</span>
    </div>
  );
}
function GoalInput({ label, value, onChange }) {
  const { c } = useTheme();
  return (
    <div>
      <label className="text-xs" style={{ color: c.textMuted }}>{label}</label>
      <input type="number" value={value} onChange={e => onChange(Number(e.target.value))} className="w-full mt-1 px-3 py-2 rounded-lg text-sm mono-num" style={{ background: c.track, color: c.text }} />
    </div>
  );
}

/* ============================== SIDEBAR / TOPBAR ============================== */

function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { c, page, setPage, dashboardName, unreadAlerts } = useTheme();
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={() => setMobileOpen(false)} />}
      <aside className={'fixed lg:sticky top-0 h-screen z-50 flex flex-col shrink-0 transition-transform duration-300 ' + (mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}
        style={{ width: collapsed ? '80px' : '248px', background: c.sidebar, borderRight: `1px solid ${c.cardBorder}` }}>
        <div className="flex items-center gap-2.5 px-5 py-6 shrink-0">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: c.accentGrad }}><Zap size={18} color="#fff" /></div>
          {!collapsed && <span className="font-bold text-base truncate" style={{ color: c.text, fontFamily: "'Space Grotesk',sans-serif" }}>{dashboardName}</span>}
        </div>
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(item => {
            const active = page === item.id;
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => { setPage(item.id); setMobileOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium"
                style={{ color: active ? c.accent : c.textSecondary }}>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: active ? c.accentSoft : 'transparent' }}><Icon size={17} /></span>
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                {!collapsed && item.id === 'alertas' && unreadAlerts > 0 && (
                  <span className="text-xs font-bold rounded-full px-1.5" style={{ background: c.warning, color: '#fff' }}>{unreadAlerts}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t shrink-0" style={{ borderColor: c.cardBorder }}>
          <button onClick={() => setCollapsed(!collapsed)} className="w-full hidden lg:flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm mb-1" style={{ color: c.textSecondary }}>
            <ChevronLeft size={17} style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
            {!collapsed && 'Recolher menu'}
          </button>
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: c.accentGrad, color: '#fff' }}>A</div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: c.text }}>Alex Morgan</p>
                <p className="text-xs truncate" style={{ color: c.textMuted }}>Administrador</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
function TopBar({ onMenuClick }) {
  const { c, isDark, setIsDark, page, period, setPeriod } = useTheme();
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md px-4 sm:px-6 py-4 flex items-center justify-between gap-3" style={{ backgroundColor: c.headerBg, borderBottom: `1px solid ${c.cardBorder}` }}>
      <div className="flex items-center gap-3 min-w-0">
        <button className="lg:hidden shrink-0" onClick={onMenuClick} style={{ color: c.text }}><Menu size={22} /></button>
        <h1 className="text-lg sm:text-xl font-bold truncate" style={{ color: c.text, fontFamily: "'Space Grotesk',sans-serif" }}>{PAGE_TITLES[page]}</h1>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <DemoToggle />
        <PeriodPicker period={period} setPeriod={setPeriod} />
        <button onClick={() => setIsDark(!isDark)} className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: c.card, border: `1px solid ${c.cardBorder}`, color: c.textSecondary }}>
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}

/* ============================== P\u00c1GINAS ============================== */

function DashboardPage() {
  const ctx = useTheme();
  const { c, demoMode, booting, kpis, prevKpis, topProducts, dailySeries, recentTransactions, goals, weekday, costs, totalCosts, setPage } = ctx;
  const [chartMetric, setChartMetric] = useState('faturamento');
  if (booting) return <DashboardSkeleton />;
  if (!demoMode) {
    return <div className="p-4 sm:p-6"><EmptyState icon={Inbox} title="Nenhuma venda encontrada" subtitle="Conecte sua conta Cakto para come\u00e7ar a acompanhar seus resultados aqui." actionLabel="Conectar Cakto" onAction={() => setPage('integracao')} /></div>;
  }
  const insights = buildInsights({ kpis, prevKpis, weekday, goals });
  const saidas = kpis.fees + kpis.refundsTotal + totalCosts;
  const DONUT_COLORS = [c.accent, c.violet, c.positive, c.warning, c.violet2];
  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 fade-in">
      <div>
        <h2 className="text-2xl font-bold" style={{ color: c.text, fontFamily: "'Space Grotesk',sans-serif" }}>Bom dia, Alex \ud83d\udc4b</h2>
        <p className="text-sm mt-1" style={{ color: c.textSecondary }}>Veja como est\u00e3o suas vendas hoje.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Wallet} label="Faturamento" value={money(kpis.grossRevenue)} delta={pct(kpis.grossRevenue, prevKpis.grossRevenue)} accent={c.accent} sparkline={sparklineFrom(dailySeries, 'faturamento')} />
        <StatCard icon={ShoppingCart} label="Total de vendas" value={num(kpis.salesCount)} delta={pct(kpis.salesCount, prevKpis.salesCount)} accent={c.violet} sparkline={sparklineFrom(dailySeries, 'vendas')} />
        <StatCard icon={TrendingUp} label="Receita l\u00edquida" value={money(kpis.netRevenue)} delta={pct(kpis.netRevenue, prevKpis.netRevenue)} accent={c.positive} sparkline={sparklineFrom(dailySeries, 'receitaLiquida')} />
        <StatCard icon={Sparkles} label="Lucro estimado" value={money(kpis.profit)} delta={pct(kpis.profit, prevKpis.profit)} accent={c.violet2} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MiniStat label="Ticket m\u00e9dio" value={money(kpis.ticket)} icon={Receipt} />
        <MiniStat label="Taxas" value={money(kpis.fees)} icon={Percent} />
        <MiniStat label="Reembolsos" value={money(kpis.refundsTotal)} icon={RefreshCw} />
        <MiniStat label="Meta do m\u00eas" value={`${goals.monthly > 0 ? Math.min(100, (kpis.grossRevenue / goals.monthly) * 100).toFixed(0) : 0}%`} icon={Target} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-2xl p-5" style={cardSx(c)}>
          <div className="flex items-start justify-between mb-1 flex-wrap gap-3">
            <div>
              <p className="text-sm" style={{ color: c.textSecondary }}>Vis\u00e3o geral das vendas</p>
              <p className="text-2xl font-bold mono-num" style={{ fontFamily: "'Space Grotesk',sans-serif", color: c.text }}>{money(kpis.grossRevenue)}</p>
            </div>
            <div className="flex gap-1 p-1 rounded-lg" style={{ background: c.track }}>
              {[{ id: 'faturamento', label: 'R$' }, { id: 'vendas', label: 'Vendas' }].map(m => (
                <button key={m.id} onClick={() => setChartMetric(m.id)} className="px-3 py-1.5 rounded-md text-xs font-semibold"
                  style={{ background: chartMetric === m.id ? c.card : 'transparent', color: chartMetric === m.id ? c.text : c.textSecondary }}>{m.label}</button>
              ))}
            </div>
          </div>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c.accent} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={c.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={c.gridLine} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: c.textMuted }} axisLine={false} tickLine={false} minTickGap={28} />
                <YAxis tick={{ fontSize: 11, fill: c.textMuted }} axisLine={false} tickLine={false} width={38} tickFormatter={v => (chartMetric === 'faturamento' ? `${Math.round(v / 1000)}k` : v)} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey={chartMetric} stroke={c.accent} strokeWidth={2.5} fill="url(#revGrad)" dot={false} activeDot={{ r: 5, fill: c.accent, stroke: c.card, strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-4" style={{ color: c.text }}>Produtos mais vendidos</p>
          <div className="space-y-4">
            {topProducts.length === 0 && <p className="text-sm" style={{ color: c.textMuted }}>Sem vendas no per\u00edodo.</p>}
            {topProducts.slice(0, 5).map((p, idx) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="text-xs font-bold w-4" style={{ color: c.textMuted }}>{idx + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: c.text }}>{p.name}</p>
                  <p className="text-xs" style={{ color: c.textMuted }}>{p.count} vendas</p>
                </div>
                <p className="text-sm font-semibold mono-num" style={{ color: c.text }}>{money(p.revenue)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-3" style={{ color: c.text }}>Fluxo de caixa</p>
          <FlowRow label="Entradas" value={kpis.grossRevenue} color={c.positive} icon={ArrowDownCircle} />
          <FlowRow label="Sa\u00eddas" value={saidas} color={c.negative} icon={ArrowUpCircle} />
          <div className="h-px my-2" style={{ background: c.cardBorder }} />
          <FlowRow label="Saldo" value={kpis.grossRevenue - saidas} color={c.accent} icon={Wallet} bold />
        </div>
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-3" style={{ color: c.text }}>Distribui\u00e7\u00e3o de despesas</p>
          {costs.length === 0 ? <p className="text-sm" style={{ color: c.textMuted }}>Nenhuma despesa cadastrada. Adicione em Financeiro.</p> : (
            <>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={costs} dataKey="value" nameKey="category" innerRadius={38} outerRadius={62} paddingAngle={3} stroke="none">
                      {costs.map((e, i) => <Cell key={e.id} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2">
                {costs.map((e, i) => (
                  <div key={e.id} className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                    <span className="flex-1 truncate" style={{ color: c.textSecondary }}>{e.category}</span>
                    <span className="mono-num font-medium" style={{ color: c.text }}>{money(e.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-3" style={{ color: c.text }}>Transa\u00e7\u00f5es recentes</p>
          <div className="space-y-3.5">
            {recentTransactions.length === 0 && <p className="text-sm" style={{ color: c.textMuted }}>Sem transa\u00e7\u00f5es no per\u00edodo.</p>}
            {recentTransactions.slice(0, 5).map(t => (
              <div key={t.id} className="flex items-start gap-2.5">
                <StatusDot status={t.status} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: c.text }}>{t.product.name}</p>
                  <p className="text-xs" style={{ color: c.textMuted }}>{fmtDateTime(t.createdAt)}</p>
                </div>
                <p className="text-sm font-semibold mono-num shrink-0" style={{ color: c.text }}>{money(t.amount)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-4" style={{ color: c.text }}>Progresso das metas</p>
          <GoalRow label="Meta de faturamento" value={kpis.grossRevenue} target={goals.monthly} money={true} />
          <GoalRow label="Meta de vendas" value={kpis.salesCount} target={goals.salesTarget} money={false} />
          <GoalRow label="Meta de lucro" value={kpis.profit} target={goals.profitTarget} money={true} />
        </div>
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-4 flex items-center gap-2" style={{ color: c.text }}><Sparkles size={16} style={{ color: c.violet }} />Insights das suas vendas</p>
          <div className="space-y-3">
            {insights.map((ins, i) => (
              <div key={i} className="flex gap-2.5 text-sm" style={{ color: c.textSecondary }}><span className="shrink-0">{ins.emoji}</span><span>{ins.text}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function VendasPage() {
  const { c, demoMode, orders, weekday, hourly, setPage } = useTheme();
  const [statusFilter, setStatusFilter] = useState('all');
  const [productFilter, setProductFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);

  if (!demoMode) {
    return <div className="p-4 sm:p-6"><EmptyState icon={Inbox} title="Nenhuma venda encontrada" subtitle="Conecte sua conta Cakto para visualizar suas vendas aqui." actionLabel="Conectar Cakto" onAction={() => setPage('integracao')} /></div>;
  }
  const filtered = orders.filter(o => {
    if (statusFilter !== 'all' && (STATUS_MAP[o.status] || {}).group !== statusFilter) return false;
    if (productFilter !== 'all' && o.product.id !== productFilter) return false;
    if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
    if (search && !(`${o.refId} ${o.id}`.toLowerCase().includes(search.toLowerCase()))) return false;
    return true;
  }).sort((a, b) => b.createdAt - a.createdAt);
  const statusGroups = [
    { id: 'all', label: 'Todas' }, { id: 'aprovada', label: '\ud83d\udfe2 Aprovadas' }, { id: 'pendente', label: '\ud83d\udfe1 Pendentes' },
    { id: 'processando', label: '\ud83d\udd35 Processando' }, { id: 'cancelada', label: '\ud83d\udd34 Canceladas' },
    { id: 'reembolsada', label: '\ud83d\udfe0 Reembolsadas' }, { id: 'falha', label: '\u26a0\ufe0f Falha' },
  ];
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="rounded-2xl p-4" style={cardSx(c)}>
        <div className="flex flex-wrap gap-2 mb-3">
          {statusGroups.map(g => (
            <button key={g.id} onClick={() => setStatusFilter(g.id)} className="px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={{ background: statusFilter === g.id ? c.accentSoft : c.track, color: statusFilter === g.id ? c.accent : c.textSecondary }}>{g.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-40">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: c.textMuted }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por ID da transa\u00e7\u00e3o" className="w-full pl-9 pr-3 py-2 rounded-lg text-sm" style={{ background: c.track, color: c.text }} />
          </div>
          <select value={productFilter} onChange={e => setProductFilter(e.target.value)} className="px-3 py-2 rounded-lg text-sm" style={{ background: c.track, color: c.text }}>
            <option value="all">Todos os produtos</option>
            {DEMO_PRODUCTS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={paymentFilter} onChange={e => setPaymentFilter(e.target.value)} className="px-3 py-2 rounded-lg text-sm" style={{ background: c.track, color: c.text }}>
            <option value="all">Todos os pagamentos</option>
            {PAYMENT_METHODS.map(m => <option key={m} value={m}>{PAYMENT_LABELS[m]}</option>)}
          </select>
          <button onClick={() => exportCSV('vendas.csv', filtered.map(orderToRow))} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5" style={{ background: c.track, color: c.text }}><Download size={14} />CSV</button>
          <button onClick={() => exportXLSX('vendas.xlsx', filtered.map(orderToRow))} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5" style={{ background: c.accentGrad, color: '#fff' }}><Download size={14} />Excel</button>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden" style={cardSx(c)}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: `1px solid ${c.cardBorder}` }}>
                {['Data', 'ID', 'Cliente', 'Produto', 'Valor bruto', 'Taxas', 'Valor l\u00edquido', 'Pagamento', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: c.textMuted }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, visibleCount).map(o => (
                <tr key={o.id} style={{ borderBottom: `1px solid ${c.cardBorder}` }}>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.textSecondary }}>{fmtDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3 mono-num whitespace-nowrap" style={{ color: c.textMuted }}>{o.refId}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.text }}>{o.customer.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.text }}>{o.product.name}</td>
                  <td className="px-4 py-3 mono-num whitespace-nowrap" style={{ color: c.text }}>{money(o.amount)}</td>
                  <td className="px-4 py-3 mono-num whitespace-nowrap" style={{ color: c.textMuted }}>{money(o.fees)}</td>
                  <td className="px-4 py-3 mono-num whitespace-nowrap font-semibold" style={{ color: c.text }}>{money(o.amount - o.fees)}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.textSecondary }}>{PAYMENT_LABELS[o.paymentMethod]}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="text-center py-10 text-sm" style={{ color: c.textMuted }}>Nenhuma venda encontrada com esses filtros.</p>}
        {visibleCount < filtered.length && (
          <div className="p-4 text-center">
            <button onClick={() => setVisibleCount(v => v + 20)} className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: c.track, color: c.text }}>Carregar mais ({filtered.length - visibleCount} restantes)</button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-4" style={{ color: c.text }}>Vendas por dia da semana</p>
          <div className="h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekday}><CartesianGrid stroke={c.gridLine} vertical={false} /><XAxis dataKey="day" tick={{ fontSize: 11, fill: c.textMuted }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11, fill: c.textMuted }} axisLine={false} tickLine={false} width={28} /><Tooltip content={<SimpleTooltip />} /><Bar dataKey="vendas" radius={[6, 6, 0, 0]} fill={c.accent} /></BarChart></ResponsiveContainer></div>
        </div>
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-4" style={{ color: c.text }}>Vendas por hor\u00e1rio</p>
          <div className="h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={hourly}><CartesianGrid stroke={c.gridLine} vertical={false} /><XAxis dataKey="hour" tickFormatter={h => `${h}h`} tick={{ fontSize: 10, fill: c.textMuted }} axisLine={false} tickLine={false} interval={2} /><YAxis tick={{ fontSize: 11, fill: c.textMuted }} axisLine={false} tickLine={false} width={28} /><Tooltip content={<SimpleTooltip />} /><Bar dataKey="vendas" radius={[6, 6, 0, 0]} fill={c.violet} /></BarChart></ResponsiveContainer></div>
        </div>
      </div>
    </div>
  );
}

function ProdutosPage() {
  const { c, demoMode, orders, topProducts, setPage } = useTheme();
  if (!demoMode) return <div className="p-4 sm:p-6"><EmptyState icon={Package} title="Nenhum produto sincronizado" subtitle="Conecte sua conta Cakto para ver o desempenho dos seus produtos." actionLabel="Conectar Cakto" onAction={() => setPage('integracao')} /></div>;
  const refundsByProduct = {};
  orders.filter(o => ['refunded', 'refund_requested', 'partially_paid'].includes(o.status)).forEach(o => { refundsByProduct[o.product.id] = (refundsByProduct[o.product.id] || 0) + 1; });
  const list = topProducts.map(p => ({ ...p, ticket: p.count ? p.revenue / p.count : 0, refunds: refundsByProduct[p.id] || 0 }));
  const mostSold = [...list].sort((a, b) => b.count - a.count)[0];
  const mostRevenue = [...list].sort((a, b) => b.revenue - a.revenue)[0];
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <RankCard emoji="\ud83c\udfc6" label="Mais vendido" name={mostSold ? mostSold.name : null} sub={`${mostSold ? mostSold.count : 0} vendas`} />
        <RankCard emoji="\ud83d\udcb0" label="Maior faturamento" name={mostRevenue ? mostRevenue.name : null} sub={money(mostRevenue ? mostRevenue.revenue : 0)} />
        <RankCard emoji="\ud83d\udce6" label="Produtos ativos" name={`${list.length}`} sub="na sua conta Cakto" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {list.map(p => (
          <div key={p.id} className="rounded-2xl p-5" style={cardSx(c)}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: c.accentSoft }}><Package size={20} style={{ color: c.accent }} /></div>
              <span className="text-xs font-semibold px-2 py-1 rounded-lg" style={{ background: c.track, color: c.textSecondary }}>{money(p.price)}</span>
            </div>
            <p className="font-semibold mb-3" style={{ color: c.text }}>{p.name}</p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><p style={{ color: c.textMuted }}>Vendas</p><p className="font-semibold mono-num" style={{ color: c.text }}>{p.count}</p></div>
              <div><p style={{ color: c.textMuted }}>Faturamento</p><p className="font-semibold mono-num" style={{ color: c.text }}>{money(p.revenue)}</p></div>
              <div><p style={{ color: c.textMuted }}>Ticket m\u00e9dio</p><p className="font-semibold mono-num" style={{ color: c.text }}>{money(p.ticket)}</p></div>
              <div><p style={{ color: c.textMuted }}>Reembolsos</p><p className="font-semibold mono-num" style={{ color: c.text }}>{p.refunds}</p></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClientesPage() {
  const { c, demoMode, orders, setPage } = useTheme();
  if (!demoMode) return <div className="p-4 sm:p-6"><EmptyState icon={Users} title="Nenhum cliente encontrado" subtitle="Conecte sua conta Cakto para visualizar sua base de clientes." actionLabel="Conectar Cakto" onAction={() => setPage('integracao')} /></div>;
  const map = {};
  orders.filter(o => o.status === 'paid').forEach(o => {
    const key = o.customer.email;
    if (!map[key]) map[key] = { ...o.customer, count: 0, total: 0, first: o.createdAt, last: o.createdAt, product: o.product.name };
    map[key].count += 1; map[key].total += o.amount;
    if (o.createdAt < map[key].first) map[key].first = o.createdAt;
    if (o.createdAt > map[key].last) { map[key].last = o.createdAt; map[key].product = o.product.name; }
  });
  const customers = Object.values(map).sort((a, b) => b.total - a.total);
  const newCustomers = customers.filter(cst => cst.count === 1).length;
  const recurring = customers.filter(cst => cst.count > 1).length;
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStat label="Novos clientes" value={num(newCustomers)} icon={Users} />
        <MiniStat label="Clientes recorrentes" value={num(recurring)} icon={RefreshCw} />
        <MiniStat label="Total de compradores" value={num(customers.length)} icon={CheckCircle2} />
      </div>
      <div className="rounded-2xl overflow-hidden" style={cardSx(c)}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr style={{ borderBottom: `1px solid ${c.cardBorder}` }}>
              {['Nome', 'Email', '1\u00aa compra', '\u00daltima compra', 'Compras', 'Total gasto', 'Ticket m\u00e9dio', 'Produto', 'Status'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: c.textMuted }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {customers.slice(0, 50).map((cst, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${c.cardBorder}` }}>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.text }}>{cst.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.textSecondary }}>{cst.email}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.textSecondary }}>{cst.first.toLocaleDateString('pt-BR')}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.textSecondary }}>{cst.last.toLocaleDateString('pt-BR')}</td>
                  <td className="px-4 py-3 mono-num" style={{ color: c.text }}>{cst.count}</td>
                  <td className="px-4 py-3 mono-num font-semibold" style={{ color: c.text }}>{money(cst.total)}</td>
                  <td className="px-4 py-3 mono-num" style={{ color: c.text }}>{money(cst.total / cst.count)}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: c.textSecondary }}>{cst.product}</td>
                  <td className="px-4 py-3"><span className="text-xs font-semibold px-2 py-1 rounded-lg" style={{ background: cst.count > 1 ? c.positive + '1c' : c.track, color: cst.count > 1 ? c.positive : c.textSecondary }}>{cst.count > 1 ? 'Recorrente' : 'Novo'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FinanceiroPage() {
  const { c, kpis, costs, setCosts, totalCosts } = useTheme();
  const [newCat, setNewCat] = useState('Marketing');
  const [newVal, setNewVal] = useState('');
  const addCost = () => {
    if (!newVal || isNaN(Number(newVal)) || Number(newVal) <= 0) return;
    setCosts([...costs, { id: 'c' + Date.now(), category: newCat, value: Number(newVal) }]);
    setNewVal('');
  };
  const removeCost = id => setCosts(costs.filter(x => x.id !== id));
  const margin = kpis.netRevenue > 0 ? (kpis.profit / kpis.netRevenue) * 100 : 0;
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-4" style={{ color: c.text }}>Receita</p>
          <LineItem label="Faturamento bruto" value={kpis.grossRevenue} />
          <LineItem label="Taxas Cakto" value={-kpis.fees} negative />
          <LineItem label="Reembolsos" value={-kpis.refundsTotal} negative />
          <div className="h-px my-2" style={{ background: c.cardBorder }} />
          <LineItem label="Receita l\u00edquida" value={kpis.netRevenue} bold />
        </div>
        <div className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-1" style={{ color: c.text }}>Lucro estimado</p>
          <p className="text-xs mb-4" style={{ color: c.textMuted }}>Estimativa: receita l\u00edquida menos os custos cadastrados abaixo.</p>
          <p className="text-3xl font-bold mono-num mb-1" style={{ color: kpis.profit >= 0 ? c.positive : c.negative, fontFamily: "'Space Grotesk',sans-serif" }}>{money(kpis.profit)}</p>
          <p className="text-sm" style={{ color: c.textSecondary }}>Margem: <span className="font-semibold" style={{ color: c.text }}>{margin.toFixed(1)}%</span></p>
        </div>
      </div>
      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <div className="flex items-center justify-between mb-4">
          <p className="font-semibold" style={{ color: c.text }}>Custos e despesas</p>
          <p className="text-sm font-semibold mono-num" style={{ color: c.text }}>Total: {money(totalCosts)}</p>
        </div>
        <div className="space-y-2 mb-4">
          {costs.map(item => (
            <div key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-xl" style={{ background: c.track }}>
              <span className="flex-1 text-sm" style={{ color: c.text }}>{item.category}</span>
              <span className="text-sm font-semibold mono-num" style={{ color: c.text }}>{money(item.value)}</span>
              <button onClick={() => removeCost(item.id)} style={{ color: c.textMuted }}><Trash2 size={15} /></button>
            </div>
          ))}
          {costs.length === 0 && <p className="text-sm" style={{ color: c.textMuted }}>Nenhum custo cadastrado ainda.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={newCat} onChange={e => setNewCat(e.target.value)} className="px-3 py-2 rounded-lg text-sm" style={{ background: c.track, color: c.text }}>
            {['Marketing', 'An\u00fancios', 'Ferramentas', 'Comiss\u00f5es', 'Outros'].map(x => <option key={x}>{x}</option>)}
          </select>
          <input value={newVal} onChange={e => setNewVal(e.target.value)} placeholder="Valor (R$)" type="number" className="px-3 py-2 rounded-lg text-sm w-32" style={{ background: c.track, color: c.text }} />
          <button onClick={addCost} className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5" style={{ background: c.accentGrad, color: '#fff' }}><Plus size={15} />Adicionar custo</button>
        </div>
      </div>
    </div>
  );
}

function MetasPage() {
  const { c, goals, setGoals, demoMode } = useTheme();
  const source = demoMode ? DEMO_ORDERS : [];
  const cadences = [
    { key: 'daily', label: 'Meta di\u00e1ria', range: getPeriodRange('today') },
    { key: 'weekly', label: 'Meta semanal', range: getPeriodRange('7d') },
    { key: 'monthly', label: 'Meta mensal', range: getPeriodRange('month') },
    { key: 'annual', label: 'Meta anual', range: getPeriodRange('year') },
  ];
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cadences.map(cad => {
          const realizado = computeKPIs(filterByRange(source, cad.range)).grossRevenue;
          const target = goals[cad.key] || 0;
          const p = target > 0 ? Math.min(100, (realizado / target) * 100) : 0;
          return (
            <div key={cad.key} className="rounded-2xl p-5" style={cardSx(c)}>
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold" style={{ color: c.text }}>{cad.label}</p>
                <div className="flex items-center gap-1">
                  <span className="text-xs" style={{ color: c.textMuted }}>R$</span>
                  <input type="number" value={target} onChange={e => setGoals({ ...goals, [cad.key]: Number(e.target.value) })} className="w-28 px-2 py-1 rounded-lg text-sm text-right mono-num" style={{ background: c.track, color: c.text }} />
                </div>
              </div>
              <p className="text-sm mb-2 mono-num" style={{ color: c.textSecondary }}>{money(realizado)} de {money(target)}</p>
              <ProgressBar value={realizado} max={target} />
              <p className="text-xs mt-2" style={{ color: c.textMuted }}>{p >= 100 ? 'Meta atingida! \ud83c\udf89' : `Faltam ${money(Math.max(0, target - realizado))} para atingir a meta.`}</p>
            </div>
          );
        })}
      </div>
      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <p className="font-semibold mb-4" style={{ color: c.text }}>Metas complementares</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GoalInput label="Meta de vendas (unidades no m\u00eas)" value={goals.salesTarget} onChange={v => setGoals({ ...goals, salesTarget: v })} />
          <GoalInput label="Meta de lucro mensal (R$)" value={goals.profitTarget} onChange={v => setGoals({ ...goals, profitTarget: v })} />
        </div>
      </div>
    </div>
  );
}

function RelatoriosPage() {
  const { c, demoMode, orders, setPage } = useTheme();
  if (!demoMode) return <div className="p-4 sm:p-6"><EmptyState icon={FileText} title="Nenhum relat\u00f3rio dispon\u00edvel" subtitle="Conecte sua conta Cakto para gerar relat\u00f3rios com seus dados reais." actionLabel="Conectar Cakto" onAction={() => setPage('integracao')} /></div>;
  const reports = [
    { id: 'vendas', label: 'Vendas', desc: 'Todas as transa\u00e7\u00f5es do per\u00edodo selecionado.', rows: () => orders.map(orderToRow) },
    { id: 'clientes', label: 'Clientes', desc: 'Base de compradores e hist\u00f3rico de compras.', rows: () => buildCustomerRows(orders) },
    { id: 'produtos', label: 'Produtos', desc: 'Desempenho de vendas por produto.', rows: () => computeTopProducts(orders).map(p => ({ Produto: p.name, Vendas: p.count, Faturamento: p.revenue })) },
    { id: 'financeiro', label: 'Financeiro', desc: 'Resumo de receita, taxas e reembolsos.', rows: () => { const k = computeKPIs(orders); return [{ FaturamentoBruto: k.grossRevenue, Taxas: k.fees, Reembolsos: k.refundsTotal, ReceitaLiquida: k.netRevenue }]; } },
    { id: 'resumo', label: 'Resumo mensal', desc: 'Vis\u00e3o consolidada do per\u00edodo selecionado.', rows: () => { const k = computeKPIs(orders); return [{ Vendas: k.salesCount, Faturamento: k.grossRevenue, ReceitaLiquida: k.netRevenue, TicketMedio: k.ticket }]; } },
  ];
  return (
    <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
      {reports.map(r => (
        <div key={r.id} className="rounded-2xl p-5" style={cardSx(c)}>
          <p className="font-semibold mb-1" style={{ color: c.text }}>{r.label}</p>
          <p className="text-sm mb-4" style={{ color: c.textSecondary }}>{r.desc}</p>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => exportCSV(`${r.id}.csv`, r.rows())} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5" style={{ background: c.track, color: c.text }}><Download size={14} />CSV</button>
            <button onClick={() => exportXLSX(`${r.id}.xlsx`, r.rows())} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5" style={{ background: c.track, color: c.text }}><Download size={14} />Excel</button>
            <button onClick={() => window.print()} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5" style={{ background: c.track, color: c.text }}><FileText size={14} />PDF</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AlertasPage() {
  const { c, demoMode, alerts, setAlerts, setPage } = useTheme();
  if (!demoMode) return <div className="p-4 sm:p-6"><EmptyState icon={Bell} title="Nenhum alerta ainda" subtitle="Assim que sua conta Cakto for conectada, voc\u00ea ver\u00e1 aqui vendas aprovadas, pagamentos pendentes e outros eventos importantes." actionLabel="Conectar Cakto" onAction={() => setPage('integracao')} /></div>;
  const markAllRead = () => setAlerts(alerts.map(a => ({ ...a, read: true })));
  const toggleRead = id => setAlerts(alerts.map(a => (a.id === id ? { ...a, read: !a.read } : a)));
  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex justify-end">
        <button onClick={markAllRead} className="text-sm font-semibold px-3 py-2 rounded-lg" style={{ background: c.track, color: c.text }}>Marcar todas como lidas</button>
      </div>
      <div className="rounded-2xl divide-y" style={{ ...cardSx(c), borderColor: c.cardBorder }}>
        {alerts.map(a => (
          <button key={a.id} onClick={() => toggleRead(a.id)} className="w-full flex items-start gap-3 p-4 text-left" style={{ borderColor: c.cardBorder, opacity: a.read ? 0.6 : 1 }}>
            <span className="text-lg leading-none mt-0.5">{a.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium" style={{ color: c.text }}>{a.title}</p>
              <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>{a.time}</p>
            </div>
            {!a.read && <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: c.accent }} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function IntegracaoPage() {
  const { c, backendUrl, setBackendUrl, integrationStatus, setIntegrationStatus, lastSync, setLastSync, demoMode, setDemoMode } = useTheme();
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const testConnection = async () => {
    if (!backendUrl) { setErrorMsg('Informe a URL do seu backend primeiro.'); return; }
    setChecking(true); setErrorMsg(''); setIntegrationStatus('checking');
    try {
      const res = await fetch(backendUrl.replace(/\/$/, '') + '/api/health', { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error('status ' + res.status);
      await res.json();
      setIntegrationStatus('connected');
      setLastSync(new Date());
    } catch (e) {
      setIntegrationStatus('error');
      setErrorMsg('N\u00e3o foi poss\u00edvel conectar. Verifique se o backend est\u00e1 no ar e se o CORS est\u00e1 liberado para este dom\u00ednio.');
    } finally { setChecking(false); }
  };
  const syncNow = async () => {
    if (integrationStatus !== 'connected') { await testConnection(); return; }
    setChecking(true); setErrorMsg('');
    try {
      const res = await fetch(backendUrl.replace(/\/$/, '') + '/api/summary');
      if (!res.ok) throw new Error();
      setLastSync(new Date());
    } catch (e) { setErrorMsg('Falha ao sincronizar. Tente novamente.'); }
    finally { setChecking(false); }
  };
  const statusMeta = {
    disconnected: { label: 'Desconectado', color: c.textMuted, dot: '\ud83d\udd34' },
    checking: { label: 'Verificando...', color: c.warning, dot: '\ud83d\udfe1' },
    connected: { label: 'Conectado', color: c.positive, dot: '\ud83d\udfe2' },
    error: { label: 'Erro de sincroniza\u00e7\u00e3o', color: c.negative, dot: '\ud83d\udfe1' },
  }[integrationStatus];
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
          <p className="font-semibold" style={{ color: c.text }}>Status da integra\u00e7\u00e3o</p>
          <span className="text-sm font-semibold flex items-center gap-1.5" style={{ color: statusMeta.color }}>{statusMeta.dot} {statusMeta.label}</span>
        </div>
        <p className="text-sm mb-4" style={{ color: c.textSecondary }}>
          Este painel \u00e9 100% frontend \u2014 o client_secret da Cakto nunca deve ficar no navegador. A conex\u00e3o real acontece por um backend pr\u00f3prio, que guarda as credenciais em vari\u00e1veis de ambiente e fala com a API da Cakto pelo servidor.
        </p>
        <label className="text-xs" style={{ color: c.textMuted }}>URL do seu backend</label>
        <div className="flex flex-wrap gap-2 mt-1">
          <input value={backendUrl} onChange={e => setBackendUrl(e.target.value)} placeholder="https://meu-backend.exemplo.com" className="flex-1 min-w-56 px-3 py-2 rounded-lg text-sm mono-num" style={{ background: c.track, color: c.text }} />
          <button onClick={testConnection} disabled={checking} className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2" style={{ background: c.accentGrad, color: '#fff', opacity: checking ? 0.7 : 1 }}>
            {checking ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />} Testar conex\u00e3o
          </button>
          <button onClick={syncNow} disabled={checking} className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2" style={{ background: c.track, color: c.text }}><RefreshCw size={14} /> Sincronizar agora</button>
        </div>
        {errorMsg && <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: c.negative }}><AlertTriangle size={12} />{errorMsg}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <MiniInfo label="\u00daltima sincroniza\u00e7\u00e3o" value={lastSync ? fmtDateTime(lastSync) : '\u2014'} />
          <MiniInfo label="Registros sincronizados" value={integrationStatus === 'connected' ? '\u2014' : '0'} />
          <MiniInfo label="\u00daltimo pedido" value="\u2014" />
          <MiniInfo label="Erros" value={integrationStatus === 'error' ? '1' : '0'} />
        </div>
      </div>

      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <p className="font-semibold mb-4" style={{ color: c.text }}>Como conectar de verdade</p>
        <ol className="space-y-3 text-sm" style={{ color: c.textSecondary }}>
          <li><b style={{ color: c.text }}>1.</b> Crie um client_id/client_secret em <code className="mono-num px-1 rounded" style={{ background: c.track }}>app.cakto.com.br/dashboard/cakto-api</code>.</li>
          <li><b style={{ color: c.text }}>2.</b> Baixe o backend de refer\u00eancia (arquivos junto desta conversa), preencha o <code className="mono-num px-1 rounded" style={{ background: c.track }}>.env</code> com essas chaves e fa\u00e7a deploy (Railway, Render, VPS \u2014 qualquer host Node).</li>
          <li><b style={{ color: c.text }}>3.</b> Em <code className="mono-num px-1 rounded" style={{ background: c.track }}>app.cakto.com.br/dashboard/apps</code>, crie um webhook apontando para <code className="mono-num px-1 rounded" style={{ background: c.track }}>{'{sua-url-do-backend}'}/webhooks/cakto</code>, selecione os eventos de compra e associe ao seu produto.</li>
          <li><b style={{ color: c.text }}>4.</b> Cole a URL p\u00fablica do backend no campo acima e clique em Testar conex\u00e3o.</li>
        </ol>
        <a href="https://docs.cakto.com.br/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold mt-4" style={{ color: c.accent }}>
          Documenta\u00e7\u00e3o oficial da API Cakto <ExternalLink size={13} />
        </a>
      </div>

      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <p className="font-semibold mb-3" style={{ color: c.text }}>Pr\u00e9-visualizar com dados de exemplo</p>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm" style={{ color: c.textSecondary }}>Enquanto n\u00e3o conecta, veja o dashboard preenchido com dados fict\u00edcios para avaliar o layout.</p>
          <ToggleSwitch checked={demoMode} onChange={setDemoMode} />
        </div>
      </div>
    </div>
  );
}

function ConfiguracoesPage() {
  const { c, isDark, setIsDark, dashboardName, setDashboardName, goals, setGoals, setPage } = useTheme();
  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-2xl">
      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <p className="font-semibold mb-4" style={{ color: c.text }}>Geral</p>
        <label className="text-xs" style={{ color: c.textMuted }}>Nome do dashboard</label>
        <input value={dashboardName} onChange={e => setDashboardName(e.target.value)} className="w-full mt-1 mb-4 px-3 py-2 rounded-lg text-sm" style={{ background: c.track, color: c.text }} />
        <div className="flex items-center justify-between">
          <div><p className="text-sm font-medium" style={{ color: c.text }}>Tema escuro</p><p className="text-xs" style={{ color: c.textMuted }}>Alterna entre modo claro e escuro.</p></div>
          <ToggleSwitch checked={isDark} onChange={setIsDark} />
        </div>
      </div>
      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <p className="font-semibold mb-1" style={{ color: c.text }}>Meta de faturamento mensal</p>
        <p className="text-xs mb-3" style={{ color: c.textMuted }}>Usada nos cards e insights do dashboard. Ajuste fino em Metas.</p>
        <div className="flex items-center gap-2">
          <span style={{ color: c.textSecondary }}>R$</span>
          <input type="number" value={goals.monthly} onChange={e => setGoals({ ...goals, monthly: Number(e.target.value) })} className="flex-1 px-3 py-2 rounded-lg text-sm mono-num" style={{ background: c.track, color: c.text }} />
        </div>
        <button onClick={() => setPage('metas')} className="text-sm font-semibold mt-3" style={{ color: c.accent }}>Ver todas as metas \u2192</button>
      </div>
      <div className="rounded-2xl p-5" style={cardSx(c)}>
        <p className="font-semibold mb-4" style={{ color: c.text }}>Notifica\u00e7\u00f5es</p>
        {['Nova venda aprovada', 'Pagamento pendente', 'Reembolso identificado', 'Meta atingida', 'Erro de sincroniza\u00e7\u00e3o'].map(n => (
          <label key={n} className="flex items-center justify-between py-2 text-sm" style={{ color: c.textSecondary }}>{n}<input type="checkbox" defaultChecked className="w-4 h-4" /></label>
        ))}
      </div>
      <p className="text-xs text-center" style={{ color: c.textMuted }}>Prefer\u00eancias salvas automaticamente.</p>
    </div>
  );
}

/* ============================== APP ============================== */

function App() {
  const [page, setPage] = useState('dashboard');
  const [isDark, setIsDark] = useState(true);
  const [demoMode, setDemoMode] = useState(true);
  const [period, setPeriod] = useState('30d');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboardName, setDashboardName] = useState('Sales OS');
  const [goals, setGoals] = useState({ daily: 350, weekly: 2200, monthly: 10000, annual: 120000, salesTarget: 150, profitTarget: 7000 });
  const [costs, setCosts] = useState([
    { id: 'c1', category: 'Marketing', value: 850 },
    { id: 'c2', category: 'An\u00fancios', value: 1200 },
    { id: 'c3', category: 'Ferramentas', value: 180 },
    { id: 'c4', category: 'Comiss\u00f5es', value: 320 },
  ]);
  const [alerts, setAlerts] = useState(DEFAULT_ALERTS);
  const [backendUrl, setBackendUrl] = useState('');
  const [integrationStatus, setIntegrationStatus] = useState('disconnected');
  const [lastSync, setLastSync] = useState(null);
  const [booting, setBooting] = useState(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  useEffect(() => { const t = setTimeout(() => setBooting(false), 650); return () => clearTimeout(t); }, []);

  useEffect(() => {
    (async () => {
      try {
        const r = await window.storage.get('dashboard-prefs', false);
        if (r && r.value) {
          const p = JSON.parse(r.value);
          if (p.dashboardName) setDashboardName(p.dashboardName);
          if (typeof p.isDark === 'boolean') setIsDark(p.isDark);
          if (typeof p.demoMode === 'boolean') setDemoMode(p.demoMode);
          if (p.goals) setGoals(g => ({ ...g, ...p.goals }));
          if (Array.isArray(p.costs)) setCosts(p.costs);
          if (p.backendUrl) setBackendUrl(p.backendUrl);
        }
      } catch (e) { /* sem prefer\u00eancias salvas ainda */ }
      setPrefsLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    const t = setTimeout(() => {
      const payload = JSON.stringify({ dashboardName, isDark, demoMode, goals, costs, backendUrl });
      window.storage.set('dashboard-prefs', payload, false).catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  }, [dashboardName, isDark, demoMode, goals, costs, backendUrl, prefsLoaded]);

  const c = isDark ? THEME.dark : THEME.light;
  const activeOrders = demoMode ? DEMO_ORDERS : [];

  const range = useMemo(() => getPeriodRange(period), [period]);
  const prevRange = useMemo(() => getPreviousPeriodRange(range), [range]);
  const orders = useMemo(() => filterByRange(activeOrders, range), [activeOrders, range]);
  const prevOrders = useMemo(() => filterByRange(activeOrders, prevRange), [activeOrders, prevRange]);
  const totalCosts = useMemo(() => costs.reduce((s, x) => s + Number(x.value || 0), 0), [costs]);
  const kpis = useMemo(() => { const k = computeKPIs(orders); return { ...k, profit: k.netRevenue - totalCosts }; }, [orders, totalCosts]);
  const prevKpis = useMemo(() => { const k = computeKPIs(prevOrders); return { ...k, profit: k.netRevenue - totalCosts }; }, [prevOrders, totalCosts]);
  const topProducts = useMemo(() => computeTopProducts(orders), [orders]);
  const paymentDist = useMemo(() => computePaymentDistribution(orders), [orders]);
  const weekday = useMemo(() => computeWeekday(orders), [orders]);
  const hourly = useMemo(() => computeHourly(orders), [orders]);
  const dailySeries = useMemo(() => computeDailySeries(orders, range[0], range[1]), [orders, range]);
  const recentTransactions = useMemo(() => [...orders].sort((a, b) => b.createdAt - a.createdAt), [orders]);
  const unreadAlerts = alerts.filter(a => !a.read).length;

  let content;
  switch (page) {
    case 'dashboard': content = <DashboardPage />; break;
    case 'vendas': content = <VendasPage />; break;
    case 'produtos': content = <ProdutosPage />; break;
    case 'clientes': content = <ClientesPage />; break;
    case 'financeiro': content = <FinanceiroPage />; break;
    case 'metas': content = <MetasPage />; break;
    case 'relatorios': content = <RelatoriosPage />; break;
    case 'alertas': content = <AlertasPage />; break;
    case 'integracao': content = <IntegracaoPage />; break;
    case 'config': content = <ConfiguracoesPage />; break;
    default: content = <DashboardPage />;
  }

  const ctxValue = {
    c, isDark, setIsDark, demoMode, setDemoMode, period, setPeriod, page, setPage,
    dashboardName, setDashboardName, goals, setGoals, costs, setCosts, totalCosts,
    alerts, setAlerts, unreadAlerts, backendUrl, setBackendUrl,
    integrationStatus, setIntegrationStatus, lastSync, setLastSync, booting,
    orders, kpis, prevKpis, topProducts, paymentDist, weekday, hourly, dailySeries, recentTransactions,
  };

  return (
    <ThemeCtx.Provider value={ctxValue}>
      <GlobalStyle />
      <div className="min-h-screen w-full flex" style={{ backgroundImage: c.bgRadial, backgroundColor: c.bg, fontFamily: "'Inter',sans-serif" }}>
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar onMenuClick={() => setMobileOpen(true)} />
          <main className="flex-1 min-w-0">{content}</main>
        </div>
      </div>
    </ThemeCtx.Provider>
  );
}

export default App;

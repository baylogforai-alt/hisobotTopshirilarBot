'use strict';

const employees = require('./employees');
const notify = require('./notify');

/**
 * CRM'DAN XABAR (15-dek-2026, BAYLOG egasi: "@topshirila_hisobot — Axliyor shu botda bor, shu botga har 2 soatda
 * «Baylog ERP'da narx berilmagan mahsulotlar bor» deb xabarnoma jo'natib tursin").
 *
 * POST /crm/notify (health.js, `x-crm-secret`):
 *   {to: 'names', names: ['Axliyor'], text, button?: {text, url}} — faol hodimlar ISM bo'yicha (CRM'dagi deklarant rolidagi xodim nomi;
 *       birinchi so'z, kirill→lotin, x→h — CRM `kpi-merge.ts nameKey` bilan bir qoida; aniq teng, bo'lmasa yagona ≥4 harfli bosh qism);
 *   {to: 'declarants', text, ...} — botdagi «📑 Deklarant» belgili faol hodimlar.
 * Matn ODDIY matn — HTML belgilar shu yerda qochiriladi. Bazaga hech narsa yozmaydi.
 * Javob: {ok, total, sent, names: [kimga], unmatched: [topilmagan/ikkilangan ism]}.
 */

const MAX_TEXT = 3500;
const MAX_NAMES = 10;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q', л: 'l', м: 'm',
  н: 'n', о: 'o', ў: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ҳ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', ъ: '', ь: '',
  э: 'e', ю: 'yu', я: 'ya',
};
/** Ismning birinchi so'zi, kichik lotin harflarda; x→h (Axliyor = Ahliyor) — CRM nameKey bilan bir xil */
const nameKey = (name) => {
  const first = String(name || '').trim().toLowerCase().split(/\s+/)[0] || '';
  return [...first].map((c) => (CYR[c] !== undefined ? CYR[c] : c)).join('')
    .replace(/[`'ʻʼ‘’]/g, '').replace(/x/g, 'h').replace(/[^a-z]/g, '');
};

/** Bitta ism uchun yagona hodim (aniq teng, bo'lmasa ≥4 harfli bosh qism bo'yicha yagona) yoki null */
const pickByName = (list, name) => {
  const k = nameKey(name);
  if (k.length < 3) return null;
  const exact = list.filter((e) => nameKey(e.full_name) === k);
  if (exact.length) return exact.length === 1 ? exact[0] : null;
  if (k.length < 4) return null;
  const pre = list.filter((e) => { const x = nameKey(e.full_name); return x.length >= 4 && (x.startsWith(k) || k.startsWith(x)); });
  return pre.length === 1 ? pre[0] : null;
};

const recipientsFor = async (body) => {
  const to = String((body && body.to) || '');
  if (to === 'declarants') return { list: await employees.listDeclarants(), unmatched: [] };
  if (to !== 'names') return null;
  const names = Array.isArray(body.names) ? body.names.map((n) => String(n || '').trim()).filter(Boolean).slice(0, MAX_NAMES) : [];
  if (!names.length) return null;
  const active = await employees.listActive();
  const out = new Map();
  const unmatched = [];
  for (const n of names) {
    const e = pickByName(active, n);
    if (e) out.set(Number(e.id), e); else unmatched.push(n);
  }
  return { list: [...out.values()], unmatched };
};

const notifyFromCrm = async (bot, body) => {
  if (!bot || !bot.telegram) return { error: 'no_bot' };
  const text = String((body && body.text) || '').trim();
  if (!text || text.length > MAX_TEXT) return { error: 'bad_text' };
  const rec = await recipientsFor(body);
  if (!rec) return { error: 'bad_to' };
  const btn = body && body.button;
  const extra = btn && typeof btn.text === 'string' && btn.text.trim() && /^https:\/\/\S+$/.test(String(btn.url || ''))
    ? { reply_markup: { inline_keyboard: [[{ text: btn.text.trim().slice(0, 60), url: String(btn.url) }]] } }
    : {};

  const list = rec.list.filter((e) => Number(e.tg_id) > 0);
  let sent = 0;
  for (const e of list) {
    const r = await notify.toUser(bot, Number(e.tg_id), esc(text), extra);
    if (r) sent += 1;
  }
  if (list.length) console.log(`[crm] xabar: ${sent}/${list.length} → ${list.map((e) => e.full_name).join(', ')}`);
  return { ok: true, total: list.length, sent, names: list.map((e) => e.full_name), unmatched: rec.unmatched };
};

module.exports = { notifyFromCrm, nameKey, pickByName, MAX_TEXT };

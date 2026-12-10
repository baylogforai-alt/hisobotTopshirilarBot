'use strict';

/**
 * Kompaniyaning doimiy hodimlar ro'yxati.
 *
 * Bot ishga tushganda shu ro'yxatdagi BAZADA YO'Q hodimlar avtomatik qo'shiladi
 * (employees.ensureMany). Bazada bor bo'lganlarga tegilmaydi — ism/lavozim/
 * faollik botdan (/hodim_qosh, /hodim_ochir) o'zgartirilgan bo'lsa saqlanib qoladi.
 * `npm run seed` esa hammasini ro'yxatdagi holatga majburan tenglashtiradi.
 */
const HODIMLAR = [
  // Odilxon — kompaniya asoschisi, BayLog boshlig'i (role=admin → davomat/KPI yo'q, hamma huquq). Jaxongir aka (CEO) — bazada, fixes.js
  // 29-okt-2026: yangi akkaunt; formerTgId — eski akkaunt bazada bo'lsa qo'shilmaydi (fixes.js profilni ko'chiradi)
  { tgId: 9123028176, formerTgId: 8726834955, fullName: 'Odilxon', position: 'Boshliq', role: 'admin' },
  { tgId: 8254184544, fullName: 'Samandar', position: 'Sotuv menejeri' },
  { tgId: 5934117099, fullName: 'Akbarali', position: 'Marketolog' },
  { tgId: 7963610051, fullName: 'Durdona', position: 'Operator' },
  // 7802923308 — 10-dek-2026 dan Asadbek (yangi ishchi) ishlatadi; Islombek profili arxivda (fixes.js asadbek-islom-akkaunti-20261210)
  { tgId: 7802923308, fullName: 'Asadbek' },
  // 7956294912 Rahmatullo (buxgalter) — 23-sen-2026 botdan chiqarildi, qayta qo'shilmasin
];

module.exports = { HODIMLAR };

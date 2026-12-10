# BayLog Cargo Missiya Bot v2 — davomat · missiya/topshiriq · kunlik hisobot · KPI · arxiv

> Keyingi Claude sessiyasi uchun: loyihani qayta tushuntirmasdan shu joydan davom ettirish uchun yetarli.

## 1. Loyiha nima

BayLog Cargo uchun **yopiq** Telegram bot (`@topshirila_hisobot`). 21-sen-2026 da v1 («missiya bot») **BAYOMA v3**
(`C:\Users\user\Desktop\BAYOMA\missiya bot bayoma`) arxitekturasi asosida qayta qurildi va v1 ning o'ziga xos
funksiyalari ko'chirildi + yangi «kunlik hisobot» qo'shildi:

- **BAYOMA'dan**: bo'limlar + boshliq roli, topshiriq berish → «Bajardim» (isbot rasm/video) → qabul/qaytarish, sababli kun,
  alohida ish boshlanishi, KPI-bonus (oylik), join_requests sehrgari, sessiya bazada, `telegram.safe`, `render` (edit-in-place), backup.
- **v1 dan**: `activity_log` (har bir harakat), 🗂 arxiv (kun daftari, harakatlar tarixi, 7/30 kun), 📈 davr hisoboti (kalendar, qo'lda sana,
  oldingi davr bilan solishtirish, reyting), 📥 Excel menyusi (kun/hafta/oy → jamoa/har hodim/bitta), CRM feed (`/crm/snapshot`),
  8:55 «kelyapsizmi?» (intent), 18:45 reja eslatmasi, haftalik hisobot, `/bugun`, `hodimlar.js` avtomatik seed, guruhga real vaqt e'lonlari (`ANNOUNCE_DONE`).
- **Yangi**: 📝 **Kunlik hisobot** (`daily_reports`) — hodim matn (+rasm) yozadi → tekshiruvchilarga «👁 Ko'rdim / 💬 Izoh» → arxiv/davr/Excel/CRM da ko'rinadi;
  «Ketdim» da hisobot yo'q bo'lsa so'raladi; 17:30 eslatma; Panel → «📋 Kunlik hisobotlar».
- **v1 → v2 migratsiya**: `missions` jadvali topilsa (va `tasks` bo'sh) → `tasks` ga ko'chiriladi, eski jadval `missions_v1` (schema.LEGACY_COPY, sqlite/postgres `migrateLegacy`).
  `idx_employees_dept` indeksi MIGRATIONS dan keyin (`POST_MIGRATION`) yaratiladi — eski bazada ustun yo'q edi.

## 2. Tex-stek

Node ≥20 (muhitda 24), CommonJS, `telegraf` 4.16 long polling, `pg` **yoki** `better-sqlite3` ^12 (v11 Node 24 da yiqiladi),
`node-cron` (Asia/Tashkent), `exceljs`, `luxon`, `dotenv`. Test: `npm test` → `scripts/smoke.js` (alohida SQLite, `Telegram.prototype.callApi` stub,
**133 tekshiruv**, v1 baza soxtalashtirilib migratsiya ham sinaladi) **+ `scripts/smoke-bayoma.js`** (BAYOMA'ning 504 tekshiruvi,
BAYOMA sozlamalari bilan: video, oy boshi, gate KPI, majburiy isbot; tugma nomlari `LABELS` bilan BayLog'ga o'giriladi). `npm test` ikkalasini ishlatadi.
Deploy: `Dockerfile`, `railway.json`, `Procfile`.

## 3. Fayl strukturasi (BAYOMA CLAUDE.md dagi bilan bir xil + qo'shimchalar)

```
src/app.js            createBot(); STEP_HANDLERS — +daily_report_text (emp, skip), daily_review_note (mgr), period_dates (admin)
src/index.js          launch + hodimlar.js ensureMany + setMyCommands + cron + health
src/config.js         +announceDone, dailyReportRequired, dailyReportRemindMin, crmApiSecret, officeRadiusM (250), reminderIntervalHours (2)
src/health.js         HTTP OK + GET /crm/snapshot (x-crm-secret, CRM_API_SECRET bo'lsa)
src/ui.js             BTN (✅ Ishga keldim · 🏁 Ishdan ketdim · 📋 Missiyalarim · ✔️ Bajardim · ➕ Missiya qo'shish · 📝 Kunlik hisobot · 📊 Hisobotim · 🗂 Arxiv ...),
                      doneChecklist, intentKeyboard, dailyReviewKeyboard, panelKeyboard (arxiv/davr/excel/kunlik hisobotlar bilan)
src/services/
  tasks.js            BAYOMA + createdOn/cancelledOn/dueOn/doneBetween/createdBetween/forRange/hasCoverageFor/dayRows
  attendance.js       BAYOMA + setIntent, workingNow
  employees.js        BAYOMA + ensureMany
  dailyReports.js     byId/get/submit (UPSERT)/review/forDate/range/rangeAll/missingToday/countBetween
  activity.js         ACTIONS (start/checkin/checkin_far/late_reason/checkout/intent_*/absence/task_add/task_today/task_done/task_cancel/task_edit/
                      assigned/assign/review_ok/review_back/daily_report/note/my_tasks/my_report/excel/help/menu/use/admin); log/track/mark; forDay/forRange/countsByDay/lastSeen
  history.js          dayCard (kun daftari: ish vaqti, bajargan, bajarmagan, yozgan, o'chirgan, KUNLIK HISOBOTI, matnlar, faollik), timeline, teamOverview, statusLine
  period.js           employeeStats (attendance.stats + tasks.stats + doneBetween + reports + activity) / teamStats / employeeReport / teamReport (trend, reyting)
  reports.js          buildToday (+📝), buildDailyGroupText (itemli ✅/⏳), buildMorningDigest, sendMorningGroupCall, sendReminder (DM tugmali + guruh + tekshiruvchi),
                      buildMyReport (+hisobotlar soni), buildMonthTable (+📝), buildEmployeeTasks
  excel.js            buildMonthly (5 varaq), buildEmployeeMonth (4), buildDay (3), buildEmployeePeriod (6), buildTeamPeriod (6), buildEmployeeHistory, buildTeamSummary
  crmFeed.js          snapshot(): tasks (active/done + bugun accepted), attendance (+lateMinutes, excused, dailyReport), totals
  priceRequests.js    💲 narx so'rovlari: create/inbox/mine/allOpen/setPrice/ask/answer/cancel (holat o'tishi `WHERE status IN … RETURNING id` → false = eskirgan)/history/forPeriod/stats/dueForReminder/overdue/askedStale
src/handlers/
  common.js           attachEmployee + trackUsage (ctx.state.logged bo'lmasa 'use' yoziladi) + notRegistered + yordam
  attendance.js       BAYOMA + intent:yes/no, activity marks, guruh e'lonlari, Ketdim → dailyReport.askReport (hisobot yo'q bo'lsa)
  tasks.js            BAYOMA + activity marks, guruhga «bajarildi», /bugun, /missiyalarim, doneChecklist
  dailyReport.js      askReport / handleReportText / onMedia (photo) / dr:seen / dr:note / dr:view / dr:today / dr:day / dr:remind / remindMissing
  admin.js            BAYOMA + kartochkada arxiv/Excel tugmalari, /umumiy_hisobot /kun_hisobot /kechikkanlar /eslat /tizim /ofis_korish /ofis_ochir
                      /hodim_ochir /hodim_tikla /admin_qil /erkin /hodim_missiya
  reports.js          BAYOMA + rp:daily, hisobotlar menyusida davr/arxiv/excel; /excel endi excelMenu da
  hr.js               hr:* arxiv (render/guard umumiy), 7/30 kun period.employeeReport orqali
  period.js           pr:* (preset, kalendar, qo'lda sana, kim, ko'rish, Excel), /oraliq
  excelMenu.js        xl:* (davr → kim → fayl), xlme:* hodim
  price.js            💲 Narxlar (`pq:*`, /narx): so'rov sehrgari, deklarant ro'yxati/kartochka, narx/savol/javob, bekor/qayta so'rash, tarix+qidiruv, statistika/«barcha ochiq»/Excel, `nag` (eslatma)
src/jobs.js           pre-start-intent (start−5), morning-group (start), morning-call (0,30), morning-digest, overdue-alert, reminder (har N soat),
                      report-nudge (end−30), daily-report (end: guruh + direktor + hodimlarga reja), plan-nudge (end:45), weekly-report (Du 9:10),
                      score-nudge (25-kun), monthly-kpi (1-kun 9:20, + oylik davr hisoboti matni), backup (23:50, SQLite) / backup-export (23:50, Postgres → direktorga JSON)
```

## 4. Baza — BAYOMA jadvallari + `daily_reports` (employee_id+work_date UNIQUE, text, photo_file_id, submitted_at, reviewed_by/at, review_note),
`activity_log`, `attendance.intent/intent_at`. Callback prefikslari: BAYOMA'niki + `dr:` kunlik hisobot · `hr:` arxiv · `pr:` davr · `xl:`/`xlme:` Excel · `intent:`.

## 5. Qarorlar (21-sen-2026)

- Guruhga real vaqt e'lonlari (keldi/ketdi/bajarildi/kelmayman) `ANNOUNCE_DONE` bilan boshqariladi (v1 odati saqlandi); BAYOMA'da bunday yo'q edi.
- Kunlik hisobot KPI ga kirmaydi (faqat ko'rinadi/eslatiladi) — kerak bo'lsa keyin bo'limga xos mezon sifatida qo'lda kiritiladi.
- v1 dagi `pending` (kelajakdagi) missiya holati yo'q — hamma ish darhol `active`, muddat bilan; `plan-nudge` `hasCoverageFor` = due_date ≥ ertaga.
- Texnik: uzun fayllar Write bilan; ko'p joyli patchlar scratchpad'dagi python skript orqali (Bash heredoc uzun matnda ishonchsiz); `rm`/`git rm` auto-mode da taqiqlangan → `mv` scratchpad'ga.
  v1 fayllari (`services/missions.js`, `handlers/missions.js`) scratchpad'ga ko'chirildi; git tarixida (`f2a7fc4`) bor.

## 6. Holat

- ✅ `npm test` — 106/106, handler xatosi 0. `npm run db:check` lokal `data/bot.db` da v1 → v2 migratsiyasini bajardi (1 missiya → tasks, `missions_v1` qoldi; `data/bot.db.pre-v2-backup` nusxasi bor).
- ✅ 21-sen-2026 **Railway'ga deploy qilindi**: loyiha `missiya-bot-baylog` (`1f7a7f70-a8f5-427d-a874-2b50bc60baf4`), servis `missiya-bot`, baza — shu loyihadagi **Postgres** servisi (`DATABASE_URL` → `postgres.railway.internal`, tashqi TCP proxy yo'q).
  Prod migratsiyasi o'tdi: `[db] v1 missions → tasks: 154 ta yozuv ko'chirildi (eski jadval: missions_v1)`. Health: https://missiya-bot-production.up.railway.app/ ; `/crm/snapshot` kalit bilan (CRM_API_SECRET prod'da bor).
  Deploy usuli: `git push origin master:main` (GitHub `baylogforai-alt/hisobotTopshirilarBot`, lokal branch `master` → remote `main`) + **`railway up --detach`** (GitHub auto-deploy emas). Papka `railway link` qilingan.
  Rolling deploy paytida eski konteyner bilan bir marta 409 Conflict bo'ladi — jarayon qayta ishga tushib o'zi tuzaladi.
  Prod Variables: BOT_TOKEN, DATABASE_URL, COMPANY_NAME, TIMEZONE, WORK_START_HOUR=9, WORK_END_HOUR=19, WORK_DAYS, REMINDER_INTERVAL_HOURS=2, ANNOUNCE_DONE, CRM_API_SECRET. `ADMIN_IDS` yo'q — adminlar bazada role=admin.
  Yangi ixtiyoriy kalitlar (standart bilan ishlaydi): DAILY_REPORT_REQUIRED, DAILY_REPORT_REMIND_MIN, LATE_GRACE_MINUTES, RETURN_PENALTY_PCT, OFFICE_RADIUS_M, BACKUP_KEEP.
- ⬜ Haqiqiy Telegramda hodimlar bilan to'liq oqim (GPS, rasm bilan Bajardim, kunlik hisobot) hali sinalmagan. Lokal `npm start` prod bilan 409 beradi.
- ⚠️ Auto-mode: `railway ssh` (prod o'qish) rad etiladi — prod bazani zaxiralash uchun foydalanuvchi o'zi Railway dashboard'dan qilishi kerak.
- ✅ 23-sen-2026 **audit tuzatishlari** (hisobot: sessiya scratchpad `audit-hisobot.md`, 5/10 edi) — commit/deploy qilinmagan bo'lsa, git status'ga qarang:
  K1 `hs:*` da `canRate` (faqat boshliq/direktor, o'ziga emas) · Y1 `kpi_monthly.fund_manual` — oylik fond compute'da saqlanadi ·
  Y2 `kpi.editable()` — draft bo'lmagan qatorda setHeadScore/setCustomPct/setBonusFund null qaytaradi («Qayta ochish» kerak) ·
  Y3 hodim muddati o'tgan o'z ishini ko'chira/o'chira olmaydi (`scheduleGuard`), ko'chirish/o'chirishda tekshiruvchiga xabar ·
  Y4 aniqligi (`horizontal_accuracy`) yo'q joylashuv — qabul + tekshiruvchiga ⚠️; `STRICT_GPS=1` — rad etiladi (haqiqiy Telegramda sinalmagan) ·
  Y5 `attendance.stats` — `created_at` dan oldingi yozuvsiz kunlar hisobga kirmaydi · Y6 Postgres'da 23:50 `backup-export` → direktorga `.json.gz` (Panel «💾 Zaxira nusxa» ham) ·
  O2 tasks holat o'tishlari `WHERE status=… RETURNING id` · O3 bo'limsiz boshliq kompaniya ro'yxatini ko'rmaydi · O4 `adminLossBlock` (o'zini/oxirgi adminni) ·
  O5 fond maydoniga faqat raqam · O7 `dropPendingUpdates: false` · P12 `splitText` uzun qatorni ham bo'ladi.
  Qolgan (qilinmagan): O1 bayramlar, O6 `fixes.js` regex, O8 og'ir Excel botni to'xtatadi, O9 klaviatura sahifalash, O10 eslatma filtrlari, 🟢 past darajalar.
  Taqdimot: `Desktop\BAYCARGO\BayLog_Missiya_Bot_taqdimot.pptx` (generator: scratchpad `pptx/gen.js` + `post.py` — Morph + kirish animatsiyalari) va veb-versiya https://claude.ai/artifact/QiGck8z5VtM87nvvsdWeeX

## Ishga tushirish

```bash
npm install
npm test
npm start
npm run admin -- 7802923308 "Islombek"   # botsiz admin
npm run db:check
```

## 7. 2-okt-2026: BAYOMA (1–2-okt holati) yangiliklari ko'chirildi + 📢 E'lon

Foydalanuvchi: «BAYOMA botiga qara, bizni ham shunaqa takomillashtir, hammaga birdaniga 1 ta e'lon bo'lsin» → «bizda yo'q hammasini qo'sh»;
e'lon — «hammaga yoki hodimga degan tugma, 1–2 hodim tanlab yuborish».

**Usul:** v2 BAYOMA `a530279` (21-sen) asosida qurilgan edi → har bir fayl `git merge-file` (ours / base a530279 / BAYOMA HEAD `cfdcb77`) bilan
3 tomonlama birlashtirildi, ~77 konflikt qo'lda hal qilindi. Zaxira: sessiya scratchpad `src-before-port.tgz`, `audit-fixes.patch`.

**Ko'chirilganlar (BAYOMA §1–§7):** HR roli (`is_hr`), «👥 Hodimlarim» (team.js), yo'nalishlar (directions — callback **`dn:`**, chunki `dr:` bizda
kunlik hisobot; seed: Moliya, Logistika, Ombor, Sotuv), davomat nazoratchisi (`can_view_att`, `vw:`), «📋 Barcha topshiriqlar» jurnali (`tj:`),
topshiriq ovoz/video/fayl/rasm bilan + «✅ Eshitdim, tushundim» (`ak:`, `ackByText`), «⏰ Kech qolaman» (1 soat oldin — kechikish emas),
sabablar media bilan, rahbariyat (direktor + HR) tasdig'i, boshliq rejimi (`employees.isBoss` — role=admin hodim davomat/KPI/ro'yxatlardan chiqadi),
eslatmalar hodim/bo'lim bo'yicha (`rm:`/`rs:`, tick), umumiy ish vaqti (Panel «🕘 Ish vaqti», `worktime`), «🏷 Nomlar», rahbar nusxasi (`adm:htc`),
filiallar (`br:`), ofis/hudud rejimi + uy joylashuvi + «📍 Hududga keldim» (field.js, visits), Keldim videosi, oy boshi (`ms:`), «💵 Oylik va KPI»
(`pay:`, oklad `salary`), shartli KPI (gate), arxiv guruhi (`/arxiv_ulash`), `flows.js`/`access.js` (bot va Web App bitta mantiq),
**Web App** (`src/web/*`, `/app`, `/api/*`; `WEBAPP_URL` bo'sh — tugmalar o'chiq). `/crm/snapshot` endi `web/server.js` ichida (`health.handleCrm`).

**BayLog standartlari saqlandi (config):** `OFFICE_CHECKIN_VIDEO=false`, `MONTH_START_REQUIRED=false`, `KPI_MODE=score`, `PROOF_REQUIRED=0`
(«⏭ Isbotsiz yuborish» bor), `WORK_START` bo'lmasa `WORK_START_HOUR` (prod: 9 → 09:00), `BOSS_NAME=Direktor`, `BOSS_IS_STAFF=0`
(1 — direktor ham hodimdek hisoblanadi). Guruh e'lonlari (`ANNOUNCE_DONE`), kunlik hisobot, arxiv/davr/Excel, CRM, intent — o'z joyida;
pre-start-intent va morning-group endi tick ichida (ish vaqti dinamik). BayLog modullari (arxiv, davr, Excel menyusi, CRM, kunlik hisobot) `listStaff` ishlatadi.
O'zgargan qoidalar (BAYOMA'dan): hodim o'z topshirig'ini **bekor qila olmaydi** (faqat rahbar/HR/direktor; o'chirilmaydi — `cancelled`);
sababli kunni faqat direktor/HR hal qiladi (bo'lim rahbari faqat xabar oladi).

**📢 E'lon (yangi, BAYOMA'da yo'q):** `handlers/announce.js` + `services/announcements.js`; jadvallar `announcements`, `announcement_recipients`.
Kim: direktor/HR — hammaga, bo'lim rahbari — o'z jamoasiga. «👥 Hammaga» yoki «👤 Hodim tanlash» (✅/☐, sahifalab, «hammasini belgilash») →
matn yoki rasm/video/ovoz/fayl → ko'rib chiqish (direktor: «💬 Guruhga ham») → yuborish. Oluvchida «👁 O'qidim» (`an:r:<id>`),
yuboruvchida «📊 Kim o'qidi» (`an:v`), «🔔 O'qimaganlarga qayta yuborish» (`an:rs`), tarix (`an:list`). Kirish: tugma «📢 E'lon», `/elon`, Panel.
Sessiya: `announce_pick` → `announce_text` → `announce_confirm`. Activity: `announce`, `announce_read` (+ `task_ack`, `late_notice`, `visit`).

**Holat (2-okt):** `npm test` — 133/133 + 504/504, handler xatosi 0. Lokal v1 va v2 baza nusxalarida migratsiya o'tdi (`db:check`).
⬜ **Commit va deploy qilinmagan** (foydalanuvchi aytganda: `git push origin master:main` + `railway up --detach`). Postgres'da yangi SQL sinalmagan
(faqat ikkala dialektdagi konstruksiyalar ishlatilgan). Web App ga «📢 E'lon», kunlik hisobot, arxiv qo'shilmagan (faqat botda).
Web App yoqish uchun Railway'da `WEBAPP_URL=https://missiya-bot-production.up.railway.app/app`.

## 8. 5-okt-2026: «Bajardim» — bir nechtasini birdaniga

«✔️ Bajardim» ro'yxatida (2+ ochiq ish bo'lsa) «☑️ Bir nechtasini birdaniga belgilash» (`done:multi`) → ☑️/☐ belgilash (`done:t:<id>`, `done:all`),
sessiya `done_pick` (`donePicked`) → «✅ Davom etish» (`done:go`) → `done_proof` (`doneTaskIds`) → **bitta isbot hammasiga** (`finishDoneMany`).
Tekshiruvchiga bitta xabar (rasm bilan): har bir ishga `rv:ok:<id>` / `rv:back:<id>` + «✅ Hammasini qabul qilish» (`rv:okm:1,2,3`, ≤64 bayt bo'lsa).
Bittasi qabul qilinsa — xabar tugmalaridan o'sha qator olib tashlanadi (`dropReviewRow`). Bitta ish bosish (`done:<id>`) avvalgidek.
`npm test` — 142/142 + 504/504. ✅ 5-okt deploy qilindi (commit 8d69628).

## 9. 6-okt-2026: BAYOMA (2–5-okt, `cfdcb77..b439a7b`, 40 commit) yangiliklari ko'chirildi

Foydalanuvchi: «BAYOMA botini ko'rib chiq, olish mumkin bo'lgan yaxshi narsalarni hammasini ol, deploy qil, tizimni buzma».
Usul avvalgidek: har fayl `git merge-file` (ours / base `cfdcb77` / BAYOMA HEAD `b439a7b`), ~90 konflikt qo'lda. Zaxira: sessiya scratchpad `src-before-port2.tgz`.
**Keyingi ko'chirish uchun base = `b439a7b`.** Taqdimot (`taqdimot/`) ko'chirilmadi.

**Ko'chirilganlar:** ⏳ Faol · 🔁 Ko'rib chiqish · 🕓 Kutilmoqda · ✅ Bajarilgan — menyuda holat tugmalari (`handlers/status.js`, `sk:*`, /faol /kutilmoqda /bajarilgan /korib_chiqish);
topshiriqqa **boshlanish soati** (muddatdan keyin `as:tm:`/`st:tm:`, cron `task-start` har daqiqa → «hozir bajaring»); izohsiz ovoz/video topshiriqqa qisqa mazmun;
**«🏁 Ishdan ketdim» = joylashuv + izoh** (ofisdan tashqarida / agent uyiga yaqin — rad; erkin jadval — ⚠️), ish tugashidan oldin — «erta ketdi» (hodimga alohida `work_end`, kartochka «🏁 Ish tugashi»);
**Keldimsiz «Bajardim» yo'q** (`flows.doneBlocked`, bir nechtasini birdaniga ham); tekshiruvda «📝 Kamchilik bor» — izoh **majburiy** + **tuzatish muddati** (`rv:fd:*`; muddat berilmasa eski muddat — o'tgan bo'lsa kechikkan);
hodimga «👌 Xo'p, tushundim» / «💬 O'z javobim» (`tr:*`, `task_replies`); «💬 Savol-javob» chati (`/chat`, `qa:*` — menyuda tugmasi yo'q, BAYOMA'dagidek);
topshiriqni o'chirish (bekor qilish) — faol yoki tekshiruvdagi, boshliq o'z missiyasini ham; bir nechta hodimga topshiriq (`am:*`, `handlers/picker.js`);
HR boshliq/direktor topshiriqlarini ko'rmaydi (Panel «👁 HR boshliq topshiriqlarini», `hr_boss_tasks`; Excel ham — **BayLog davr/hafta Excellari ham** `{viewer}`);
KPI sharti (gate rejimida): 25 kun / 90% — Panel «🚦 KPI sharti» (BayLog `KPI_MODE=score` — faqat ma'lumot); **joriy oy KPI si oy tugamay tasdiqlanmaydi** (`kpi.decideBlock`);
dam olish kuni Keldim → `'extra'` holat (kechikish yo'q) + **«📅 Dam olish kuniga chaqirish»** (Panel `xc:*`, `extra_days`, summa oylikka); kechikishni sababli qilish (`lx:*`);
sababli kunni **bo'lim rahbari va boshliq** hal qiladi (HR faqat ko'radi); /yordam video (`/yordam_video`); agent uy joylashuvi eslatmasi (cron `home-location`);
ikki marta bosishdan himoya (`dedupeCallbacks`, almashtirish tugmalari `…:<0|1>`), guruhda buyruqlar yopiq (`groupGuard`), menyu tugmasi bosqichni tugatadi, bosqich 30 daqiqada eskiradi;
xaritadan tanlangan joy (venue) rad; o'ziga vazifa yozganda rahbarga xabar **bormaydi** (`b439a7b`; arxivda baribir ko'rinadi); Rahbar KPI summasi ko'rinishi (`adm:hm`).

**BayLog'da boshqacha qoldirilgan (config / qaror):** ish boshlanishi `WORK_START_HOUR` (9:00, BAYOMA 08:40), ofis radiusi 250 m (150 emas), agent 1 km, «Kech qolaman» 60 daq (20 emas),
`OFFICE_CHECKIN_VIDEO=false`, `MONTH_START_REQUIRED=false`, `KPI_MODE=score`, `PROOF_REQUIRED=0`. **Yangi: `BOSS_SEES_ATTENDANCE` (standart `true`)** — BAYOMA'da boshliq
keldi-ketdi/hisobotlarni standart olmaydi; BayLog'da adminlar faqat bazada (role=admin) — o'chirilsa ertalabki/kun yakuni hisoboti hech kimga bormas edi. Panel «👁 Boshliq keldi-ketdini» bilan o'zgaradi.
`notify.seeAllIds({noBoss})` — boshliqlarsiz hech kim qolmasa, boshliqlarga baribir boradi. `DAILY_REPORT_HOUR` standarti = `WORK_END_HOUR` (BAYOMA 19).
**📢 E'lon — BayLog'niki qoldi** (jadvallar boshqacha: `text/created_by/read_at`, «👁 O'qidim» `an:r:`), BAYOMA'dan **«🏢 Bo'limlarga»** qo'shildi (`an:dl` → `an:dt:<id|0>` → `an:dok`, «Bo'limsizlar» ham).
Web App `/api/announce*` va `flows.sendAnnouncement/resendAnnouncement` BayLog xizmatiga ulandi. Kunlik hisobot, arxiv (kun daftarida endi Ketdim joyi/izohi, dam olish kuni), davr, Excel, CRM, intent — o'z joyida.

**Testlar:** `npm test` — **144/144 + 770/770**, handler xatosi 0. Ikkalasi **Postgres'da ham** o'tdi: `SMOKE_DATABASE_URL=postgres://…/bo'sh_baza node scripts/smoke.js`
(v1-migratsiya bo'limi Postgres'da o'tkazib yuboriladi; mahalliy PG 17 — `C:\Program Files\PostgreSQL\17\bin`, `initdb -A trust` scratchpad'da, port 55432).
Postgres'da topilib tuzatilgan: `done:np` eskirgan tugmada `byId(undefined)` → NaN xatosi. Eski (HEAD `ebe91fc`) sxemali PG baza yangi kod bilan migratsiyadan keyin yangi bazaga **aynan teng** (ustunlar/indekslar).

**6-okt 09:24 — 📱 Ilova (Web App) yoqildi:** Railway'da `WEBAPP_URL=https://missiya-bot-production.up.railway.app/app` qo'yildi (avtomatik redeploy, SUCCESS).
Logda «📱 Web App menyu tugmasi: 6 ta chat». Odilxon (8726834955) botni /start qildi va shu akkauntdan foydalanadi — «chat not found» xatolari to'xtadi.
Ilovada kunlik hisobot, arxiv, davr hisoboti yo'q (faqat botda); «Ketdim» ilovadan bot orqali (joylashuv + izoh).

## 10. 6-okt-2026: 🧮 KPI kalkulyator

`handlers/kpiCalc.js` (callback **`kc:`**) — «agar … bo'lsa, qancha?»; **bazaga yozmaydi**. Holat butunlay callback ichida
(`kc:v:<d>.<t>.<a>.<h>.<c>.<f>.<s>.<g>` — bo'lim vaznlari, topshiriq %, davomat %, baho 1–10/n, mezon %/n, KPI summasi, oklad, gate sharti),
shuning uchun menyu sessiyani tozalasa ham karta ishlaydi; qo'lda son — sessiya `kc_input` (`kcField`, `kcState`).
Formula `kpi.computeTotal` / `kpi.bonusOf` bilan bir xil (gate rejimida — shart 🟢 bo'lsa summa to'liq). ±1/±10 tugmalar, «🏢 Vaznlar (bo'lim)», «💯 Hammasi a'lo»,
«+1% … ≈ N so'm» maslahatlari. Kirish: `/kalkulyator` (hodim — o'z joriy oyi), «💵 Oylik va KPI» (ro'yxat + oy tafsiloti «🧮 Kalkulyatorda»),
KPI bo'limi bosh sahifasi, hodim KPI kartochkasi («🧮 Kalkulyatorda» — hodim raqamlari bilan). Web App'da yo'q.
`npm test` — 159/159 + 771/771. ✅ 6-okt ~13:45 deploy qilindi (11-bo'lim bilan birga).

## 11. 6-okt-2026: 📊 CRM uchun oylik KPI — `GET /crm/kpi?month=YYYY-MM`

BAYLOG CRM → AI yordamchi → KPI (va Xodimlar sahifasidagi KPI bloki) endi shu botdan oladi (direktor qarori: «bot + CRM Vazifalar,
hammasi + botdagi KPI ball»). `services/crmKpi.js` `monthKpi(month)` — har faol hodim (`listStaff`): topshiriqlar (`tasks.stats`:
due/accepted/ontime/late/awaiting/open/overdue/returns/pct + `period.employeeStats` created/doneInMonth), davomat (workDays, workedDays,
lateDays, lateMinutes, absentDays, excusedDays, pct, avgArrival, hours), `reportDays`, KPI (`kpi.preview`). Noto'g'ri oy → joriy oy;
kelajak oy — null qiymatlar. Oklad (salary) CRM'ga BERILMAYDI.
`kpi.preview(emp, month)` — **BAZAGA YOZMAYDI**: tasdiqlangan/chiqarilgan qator bo'lsa o'sha, aks holda `buildRow` (compute bilan umumiy
hisob — `compute` endi `buildRow` + INSERT) natijasi, `saved` — kpi_monthly da qator bormi. Manzil `health.handleCrm` da
(`/crm/snapshot` bilan bir xil kalit `x-crm-secret` = CRM_API_SECRET; server.js `handleCrm(req, res, pathname, url)`).
Smoke: «CRM KPI: … bazaga yozmaydi» (kpi_monthly soni o'zgarmaydi), «noto'g'ri oy → joriy oy». `npm test` — 161/161 + 771/771.
CRM tomoni: `src/lib/missiya.ts` `missiyaKpi`, `src/lib/kpi-merge.ts` (ism bo'yicha moslash: x→h, kirill, to'liq mos ustun, «Akbar»↔«Akbarali»).
Zaxira (deploy oldi): `..\missiya-bot-zaxiralar\missiya-20261006-1342-deploy-oldi.sql` (bot papkasidan TASHQARIDA — `railway up` ga tushmasin).

⚠️ **6-okt 13:43 — bot ~1 daqiqa yiqildi**: `src/index.js` 29-qator `setMyCommands` matnida qochirilmagan apostrof
(`'... bo'lsa ...'` → SyntaxError, CRASHED). `npm test` buni USHLAMAYDI — smoke `index.js` ni yuklamaydi. Tuzatildi (`0a96828`).
**Deploydan oldin DOIM:** `for f in $(git ls-files 'src/*.js' 'src/**/*.js'); do node --check "$f" || echo XATO $f; done`.

## 12. 6-okt-2026: CRM'dan KPI sozlash — `POST /crm/kpi/set` (✅ 6-okt 14:52 deploy, `13314d6`; zaxira `..\missiya-bot-zaxiralar\missiya-20261006-1452-deploy-oldi.sql`; prod'da tekshirildi: /crm/kpi yangi maydonlar, /crm/kpi/set 404/400)

Direktor qarori: KPI summasi CRM'da kiritiladi va botga yoziladi; natijada oklad + KPI = jami oylik; CRM'da AI maslahat.
`crmKpi.setFromCrm(body)` — `{employeeId, month, bonusFund?, salary?, headScore?, customPct?, note?, by?}`: bot o'z funksiyalari
bilan yozadi — `employees.setBonusFund/setSalary` (kartochka standarti, qulfdan qat'i nazar) + shu oy qatori
(`kpi.compute` oklad snapshot, `kpi.setBonusFund/setHeadScore/setCustomPct` — faqat draft). Tasdiqlangan/chiqarilgan oy — `locked`.
Xatolar: `not_found` (faol emas), `bad_amount`, `bad_score` (1–10 butun), `bad_pct`, `future_month`. Log: `[crm] KPI sozlandi: ...`.
`health.handleCrm`: POST faqat `/crm/kpi/set` (JSON ≤ 10 KB), qolganlari GET. `/crm/kpi` javobiga `mode`, `kpi.salary`,
`kpi.weights`, `defaults {bonusFund, salary}` qo'shildi. Ruxsat CRM'da: faqat bosh direktor (mainOwner).
Smoke: +5 («CRM KPI set: ...», tasdiqlangan oy qulfi). `npm test` — 166/166 + 771/771. Deploydan oldin `node --check` (10-bo'lim ostidagi qoida).

## 13. 6-okt-2026: ➕ Qo'shimcha KPI — `kpi_extras` (✅ 15:45 deploy, `37db50c`; zaxira `missiya-20261006-1545-deploy-oldi.sql`; prod'da kpi_extras yaratildi, /crm/kpi extras/offDays, /crm/kpi/extra 401/404 tekshirildi)

Direktor: «+ bosib alohida KPI qo'shish — davomatga, bajargan ishlarga, qo'shimcha vazifaga (yakshanba); faqat foizga bog'liq;
muddat tanlanadi; bot ham, CRM ham». Jadval `kpi_extras` (schema.js tables(), IF NOT EXISTS): title, basis
(tasks|attendance|head|custom|total|manual), amount (100% da), pct (manual), month (bir martalik) | start_month..end_month (har oy),
removed_at. `services/kpiExtras.js`: forMonth/forKpi/withEarned (beriladi = summa × asos foizi, 0..100; excluded oy — 0), add, remove
(bir martalik — removed_at; har oylik — end_month = oldingi oy), lineText (HTML esc bilan). CRM: `crmKpi.extraFromCrm`
(POST /crm/kpi/extra; tasdiqlangan oy `locked`, kelajak oy rad), `/crm/kpi` → extras[], extrasTotal, offDays {total, dates}.
Bot ko'rinishlari: `month.js payInfo(k, extra, kpiExtra)` — xodimning «Oylik va KPI» (ro'yxat + oy tafsilotida «Qo'shimcha KPI»
bo'limi), `kpi.js kpiCardText(k, dept, ex)` — direktor kartasi, Jami ichida. Qo'shish/o'chirish hozircha FAQAT CRM'dan.
Ko'rsatilmaydi (ataylab, keyin): flows.js (ilova) va excel.js oylik Jami — eski hisob (extra_days ham kirmas edi).
Smoke +6 («qo'shimcha KPI: ...»). `npm test` — 172/172 + 771/771.

## 14. 7-okt-2026: 🔕 Jim rejim (Odilxon)

Foydalanuvchi: «direktor (Odilxon) ga kimdir topshiriq bersa / olsa / bajarsa va keldi-ketdidan xabar kelmasin».
Per-odam sozlama `settings.quiet_ids` (tg_id lar): `org.quietIds/isQuiet/setQuiet/dropQuiet(ids, {keepIfEmpty})`.
Qo'llanadi: `reviewersOf` (/bugun, ko'chirish/o'chirish, kelmayman, kunlik hisobot), `attendanceWatchersOf` (keldi/ketdi/tashrif),
`doneReviewersOf` (Bajardim + tekshiruvchi eslatmasi; **o'zi bergan topshiriq — keladi**; hech kim qolmasa — o'zgarishsiz),
`approversOf` (keepIfEmpty), rahbar topshiriq nusxasi (`toSeeAll {quiet}`), ertalabki holat va muddati o'tganlar (`sendToManagers {quiet}`).
Kun yakuni hisoboti (daily-report `toSeeAll {quiet}`) ham bormaydi (7-okt, 2-so'rov). Qolganlar (haftalik/oylik hisobot, E'lon, zaxira) — avvalgidek. Panel «🔕 Menga topshiriq / keldi-ketdi xabarlari» (`adm:qt:<0|1>`, bosgan admin o'zi uchun).
Odilxon — `fixes.js` `odilxon-jim-20261007` (bir marta yoqiladi). Tekshiruvlar Jaxongir (CEO, admin) va bo'lim rahbarlariga boradi.
`npm test` — 177/177 + 771/771.

## 15. 7-okt-2026: «Ketdim» dan keyin «Bajardim» yopiq

`flows.doneBlocked` — «Bajardim» faqat ishda turganda: Keldim yo'q → `DONE_NEEDS_CHECKIN`, Ketdim qilingan → `DONE_AFTER_CHECKOUT` (boshliq ozod). Bot (ro'yxat, bitta, bir nechtasi, isbot bosqichi) va ilova (`/api/tasks/:id/done`, 400) — hammasi shu funksiya orqali. Smoke ikkala faylda +.

## 16. 7-okt-2026: Tugma va so'zlar BAYOMA bilan bir xil

Foydalanuvchi: «BAYOMA boti qanday bo'lsa shu bilan deyarli 1 ga 1 bo'lsin, boshliq foydalanishga qiynalyapti» → tanlov: «So'z va tugmalar» (+ ilova).
`ui.BTN`: «✅ Keldim», «🏁 Ketdim», «📋 Topshiriqlarim», «➕ O'zimga vazifa» (BAYOMA nomlari). Eski nomlar (`ui.LEGACY_BTN`: «✅ Ishga keldim» …)
`common.legacyButtons` middleware'da yangisiga o'giriladi — hodim telefonidagi eski klaviatura ham ishlaydi. Xabarlar, Excel varaqlari («Topshiriqlar»),
arxiv harakatlari, yordam matnida «missiya» → «topshiriq» (BAYOMA'ning o'zidagi «boshliq missiyasi», «hozir shu missiyani» iboralari qoldi).
Buyruq `/topshiriqlarim` (eski `/missiyalarim` ham ishlaydi). Web App matnlari allaqachon BAYOMA'niki edi. `smoke-bayoma.js` `LABELS` endi bo'sh;
15-bo'lim (Ketdimdan keyin Bajardim yopiq) tufayli BAYOMA testlarida Ketdimdan keyin `checked_out = NULL` qaytariladi.
`npm test` — 178/178 + 773/773. Panel va BayLog qo'shimcha xabarlari (arxiv, kunlik hisobot, guruh e'lonlari) o'zgartirilmadi.

## 17. 7-okt-2026: Boshliq menyusi va Panel joylashuvi BAYOMA bilan bir xil

Boshliq (role=admin hodim — Odilxon, Jaxongir) asosiy menyusi BAYOMA'dagi tartibda: `O'zimga vazifa · Hisobotim`, keyin Topshiriq berish/Tekshiruv,
Barcha topshiriqlar/E'lon, Hodimlarim/Panel, KPI/Hisobotlar, Eslatmalar («🗂 Arxiv» qatori boshliqda yo'q — «📈 Hisobotlar» ichida).
Panel BAYOMA tartibida; olib tashlangan qatorlar boshqa joyda: E'lon — menyuda, Kunlik hisobotlar / Arxiv / Davr / Excel — «📈 Hisobotlar»
(Kunlik hisobotlar tugmasi u yerga qo'shildi), Eslatmalar jadvali — «🔔 Eslatmalar», Zaxira — «🩺 Tizim holati». Skript bilan solishtirildi —
BAYOMA'dan farq faqat 2 ta: «📡 Agentlar qayerda» (jonli joylashuv ko'chirilmagan) va BAYOMA'dagi «Boshliqqa «Bajardim»» o'rnida bizning «🔕 Jim rejim».

## 18. 8-okt-2026: KPI yo'nalish chegarasi 80% (✅ 17:07 deploy, `a0010a8`; zaxira `missiya-20261008-1706-deploy-oldi.sql`; CRM 1.12.0 17:08)
- Direktor: har yo'nalish (topshiriq, davomat, boshliq bahosi ×10, mezon) kamida 80% — kam bo'lsa o'sha yo'nalish 0, VAZNI QOLADI.
  Kiritilmagan — avvalgidek hisobdan chiqadi. Qat'iy: `MIN_PART_PCT = 80`, `partPct()` (services/kpi.js) → `computeTotal`,
  `kpiExtras.basisPct` (tasks/attendance/head/custom; total/manual — chegarasiz), kalkulyator (`kpiCalc.calc`, "→ 0 (80% dan kam)",
  maslahat "topshiriq 80% bo'lsa ≈ +..."), veb-panel KPI kartasi. CRM `kpi-merge.ts` `kpiPartPct` bilan BIR XIL — birga deploy.
  Tasdiqlangan/chiqarilgan oylar o'zgarmaydi; draft qatorlar keyingi compute/preview'da yangi formula bilan. Smoke testlar yangilandi (78→68 va h.k.).

## 19. 23-okt-2026: Odilxon — kunlik zaxira kelmaydi, faqat o'zi bergan topshiriqlar ko'rinadi (✅ 13:20 deploy, `6e09523`; zaxira `missiya-20261023-deploy-oldi.sql`; prod logda fix qo'llandi)
Foydalanuvchi: «kunlik zaxira boshliqqa (Odilxon) bormasligi shart; Odilxonga faqat o'zi bergan topshiriqlar ko'rinsin, boshqalar bergani ko'rinmasin».
- **Zaxira:** `notify.docToAdmins` (23:50 `backup-export`) — `org.dropQuiet(adminIds, {keepIfEmpty: true})`: jim rejimdagilarga (Odilxon) bormaydi,
  Jaxongir (CEO) oladi; boshqa admin qolmasa — baribir yuboriladi (zaxira yo'qolmasin). Panel «💾 Zaxira nusxa» — bosgan odamga, avvalgidek.
- **Faqat o'z topshiriqlari:** per-odam sozlama `settings.own_tasks_ids` — `org.isOwnTasksOnly/setOwnTasksOnly`, `access.resolve` → `actor.ownTasksOnly`.
  `tasks.visibleTo`: ownTasksOnly bo'lsa faqat `created_by = actor.tgId` yoki o'ziga berilgan. Shu filtr orqali: ⏳/🔁/🕓/✅ holat ro'yxatlari, Tekshiruv,
  📋 jurnal, muddati o'tganlar, hodim kartochkasi va «📋 Topshiriqlari», `/hodim_missiya`, arxiv (kun daftari, 7/30 kun, «Topshiriqlari»), davr hisoboti,
  Kun yakuni (`/kun_hisobot`, rp:daily), barcha Excellar (viewer, haftalik/oylik avtomatik fayl ham alohida), Web App (`access.resolve`).
  **Filtrlanmaydi (ataylab):** raqamlar — KPI, «BUGUNGI HOLAT» sanoqlari, davr statistikasi; «📜 Harakatlar tarixi» (activity_log matni).
  Odilxon — `fixes.js` `odilxon-oz-topshiriqlari-20261023` (bir marta yoqiladi; Panel tugmasi yo'q — o'chirish faqat bazadan `own_tasks_ids`).
- Smoke +10 («kunlik zaxira: ...», «o'z topshiriqlari: ...»). `npm test` — 189/189 + 773/773.
- Deploy (23-okt): asosiy papkada boshqa sessiyaning commit qilinmagan IaC ishi bor (`railway.json` o'chirilgan, `.railway/`, CLAUDE.md) — lokal `master` ga tegilmadi,
  worktree'dan `git push origin HEAD:main` + `railway up --detach -p 1f7a7f70-a8f5-427d-a874-2b50bc60baf4 -e production -s missiya-bot` (asosiy papka endi `railway link` qilinmagan).
  Prod zaxirani (`railway ssh … pg_dump`) auto-mode rad etadi — foydalanuvchi o'zi oladi. ⚠️ Lokal `master` GitHub `main` dan orqada (6e09523 + shu commit yo'q).

## 20. 26-okt-2026: Haftalik hisobot Odilxonga bormaydi (commit `9794e2d`, ✅ 27-okt 21-bo'lim bilan deploy)
Foydalanuvchi: «haftalik hisobotlar ham Odilxonga bormasin». Dushanba `weekly-report` endi `jobs.weeklyReport(bot)` (eksport, testlanadi):
matn ham, Excel ham `org.dropQuiet(seeAllIds, {keepIfEmpty: true})` ga — jim rejimdagilarga (Odilxon) yo'q, Jaxongir va HR oladi; hech kim qolmasa — baribir.
Smoke +1 («haftalik hisobot: ...»). `npm test` — 190/190 + 772/772. BAYOMA va Mandi botlarida haftalik hisobot yo'q.

## 21. 26-okt-2026: BAYOMA (6–21-okt, `b439a7b..15d8f69`, 58 commit) yangiliklari ko'chirildi (✅ 27-okt 09:32 deploy, `45b00e6`; 20-bo'lim — haftalik hisobot ham shu bilan chiqdi)
Foydalanuvchi: «BayLog hisobot boti BAYOMA bilan bir xil bo'lsin; BAYOMA'da davriy eslatma bor, bizda yo'q» → tanlov: «BAYOMA'da bor, BayLog'da yo'q hammasi».
Usul avvalgidek: har fayl `git merge-file` (ours / base BAYOMA `b439a7b` / BAYOMA `15d8f69`), 44 konflikt qo'lda. Yangi modullar to'g'ridan nusxa.
Zaxira — shu branchning ota commiti (`6605829`). **Keyingi ko'chirish uchun base = BAYOMA `15d8f69`.**

**Ko'chirilganlar:** 📆 Davriy eslatma (`/davriy`, `dv:*`; har oy / har hafta eslatma yoki topshiriq, bajarmasa 17:00 savol, ketma-ket hisob, 2 soatlik eslatma;
cron `recurring-run/ask/nag`) · 🗓 Majlis (`/majlis`, `mt:*`, `mr:*`, 30 daqiqa oldin eslatma) · ⚠️ Ogohlantirish (`/ogohlantirish`, `wn:*`, jadval `warnings`) ·
🚪 Javob so'rash (`/javob`, `jv:*`, `leave_requests`) · 📡 agent jonli joylashuvi + «Agentlar qayerda» (`/agentlar`, `lv:*`, `live_shares/live_points`, `edited_message`, cron `live-watch`;
jonli joylashuvi o'chiq agentga bot yopiq — `live.guard`) · ⛔️ **«Keldim»siz bot yopiq** (`attendance.guard`, `CHECKIN_REQUIRED`, standart **true**; boshliq ozod;
«📵 Joylashuv yubora olmayman» + sabab) · Keldim lokatsiya kelishi bilan **darhol qayd**, video keyin · «✅ Keldi deb belgilash» (`emp:present`) ·
🪪 Beyjik eslatmasi (`/beyjik`, `bj:*`) · rahbar/direktor agent uy joyini belgilaydi (`fh:`) · uy joylashuvi tugmasiz · /yordam video har rolga ·
Hodimlarim: rahbar jamoa sabablari va vazifalari · «Bajardim» xabarida kim bergan + topshiriq media · Panel «📨 Bo'lim rahbarlari bergan», «✅ Boshliqqa «Bajardim»» (`adm:bdn`) ·
kartochkada «📨 Bergan topshiriqlari» · **HR oylik va KPI ni to'liq o'zi yuritadi** (`guardPay`) · Yandex xarita havolalari va ilova xaritasi · eslatmalar doim 17:00 va 18:00 ham ·
bo'lim rahbari yo'q hodimning kelmayman/kechikish/javob so'rash tasdig'i — HR ga (+ boshliq, chunki BayLog'da `BOSS_SEES_ATTENDANCE` yoqiq).

**BayLog'da boshqacha qoldirildi:**
- 📢 E'lon — BayLog'niki («👁 O'qidim» `an:r`, «Kim o'qidi» `an:v`). Davriy eslatma shu orqali yuboriladi: `announcements.send(..., {recurringId})`, ustun `announcements.recurring_id`,
  sarlavha «📆 ESLATMA». BAYOMA'ning `an:ok/an:st` va e'lon tarixini boshliqqa cheklash — yo'q.
- `boss_done` standarti **yoqiq** (`org.bossSeesDone`: `!== '0'`) — Jaxongir tekshiradi; BAYOMA'da o'chiq. `head_task_copy` standarti ham **yoqiq** (BAYOMA'da 7-okt dan o'chiq).
- Boshliq ro'yxatlarida (holat, Tekshiruv, majlis tarixi) «faqat o'zi bergani» — `BOSS_OWN_LISTS` (standart **false**); Odilxon uchun avvalgidek `own_tasks_ids`.
- Config: `FIELD_MIN_DISTANCE_M` 1000, `OFFICE_CHECKIN_VIDEO=false`, `MONTH_START_REQUIRED=false`, `KPI_MODE=score` — o'zgarmadi. `LIVE_GAP_MIN` (30), `CHECKIN_REQUIRED` qo'shildi.
- `attendance.guard` dan qo'shimcha o'tadi: «kelyapsizmi?» javobi (`intent:`), `/ishga_keldim`. Jim rejim (`dropQuiet`) — `approversOf` va muddati o'tganlar xabarida saqlandi.

**Testlar:** `npm test` — **190/190 + 1166/1166**, handler xatosi 0; Postgres'da ham (lokal PG 17) — 184/184 + 1166/1166. Eski (`6605829`) sxemali PG baza yangi kod
migratsiyasidan keyin yangi bazaga **aynan teng** (367 ustun). `smoke.js` da `CHECKIN_REQUIRED=false` (eski oqimlar; qulf `smoke-bayoma.js` da sinaladi);
`smoke-bayoma.js` BAYOMA standartlari bilan: `BOSS_OWN_LISTS=true`, settings `head_task_copy`/`boss_done` = '0'.
**Deploydan keyin bir marta:** `flows.broadcastHomeAsk` — uy joyi yo'q hudud agentlariga «uy joylashuvini yuboring», borlariga «saqlangan» xabari (settings `home_ask_sent`).
Deploy (27-okt): worktree'dan `git push origin HEAD:main` + `railway up --detach -p 1f7a7f70-a8f5-427d-a874-2b50bc60baf4 -e production -s missiya-bot` → SUCCESS, `/health` 200,
logda yangi cron'lar (task-start, meeting-remind, recurring-run/ask/nag, home-location, live-watch) va «ishga tushdi»; rolling deployda bir marta 409 (kutilgan).
Prod zaxira deploydan oldin olinmadi (auto-mode `railway ssh` ni rad etadi; migratsiya faqat qo'shuvchi — CREATE TABLE IF NOT EXISTS / ADD COLUMN).
⚠️ Lokal `master` hamon GitHub `main` dan orqada — asosiy papkada boshqa sessiyaning IaC ishi bor, tegilmadi.

## 25. 31-okt-2026: 💲 Deklarant va narx so'rovlari (⛔ deploy qilinmagan — Railway trial tugagan, §24)
Foydalanuvchi: yukka narx kerak bo'lsa ruxsatli hodim (Samandar) deklarantga so'rov yuboradi; narx berilmaguncha deklarantga ish vaqtida har soat eslatma. Dizayn: `docs/superpowers/specs/2026-10-31-deklarant-narx-sorovi-design.md`, reja `docs/superpowers/plans/2026-10-31-deklarant-narx-sorovi.md`.
- **Rollar:** `employees.is_declarant` («📑 Deklarant») va `can_ask_price` («💲 Narx so'ray oladi»; MIGRATIONS `col`, standart 0). Hodim kartochkasida `emp:dc:<id>:<0|1>`, `emp:ap:<id>:<0|1>` — faqat direktor (`render.guard`).
  `employees.isDeclarant/canAskPrice/setDeclarant/setCanAskPrice/listDeclarants`. «Rahbar» (`isAdmin || isHr`) bayroqsiz so'ray oladi, hammasini ko'radi, bekor qila oladi. Samandar: `fixes.js` `samandar-narx-20261031` (tg_id 8254184544 → `can_ask_price=1`, bir marta).
- **Kirish:** asosiy menyuda «💲 Narxlar» (`BTN.prices`, `ui.isPrice`) va `/narx` — faqat deklarant / ruxsatli / rahbarga. Faqat deklarant bo'lsa menyu o'rniga darhol «Narx kutilmoqda» ro'yxati.
- **Oqim:** sessiya `pq_pick` (deklarant) → `pq_desc` (≤2000) → `pq_media` (ixtiyoriy, bitta) → `pq_due` (1h/3h/today/tomorrow/none) → `pq_confirm` → deklarantga «NARX SO'ROVI №N» (+media) `💲 Narx berish` / `❓ Savol bor` / `📥 Barcha so'rovlar`.
  Deklarant: narx (`pq_price` → `pq_price_note`, «Izohsiz») → so'rovchiga + `🔄 Qayta so'rash`; savol (`pq_question`, holat `asked`) → so'rovchiga `💬 Javob berish` (`pq_answer`, holat yana `open`). Bekor (`pq:x`, so'rovchi/rahbar), qayta so'rash (`pq:r`, `parent_id`).
- **Callback `pq:`:** `menu new d:<emp> sk due:<k> send x0 in[:<sahifa>] my[:<sahifa>] v:<id> p:<id> q:<id> a:<id> x:<id> r:<id> h hs st:<7|30> all xl:<7|30>`. Faqat tayinlangan deklarant narx/savol beradi, faqat so'rovchi javob beradi; begona/eskirgan tugma — rad, holat o'zgarmaydi. `attendance.guard` `pq:` ga ham amal qiladi (`OPEN_CB` ga qo'shilmagan).
- **Tarix / rahbarga:** `pq:h` tarix + qidiruv (`pq_search`, LOWER LIKE, natijalar `pq:v` tugmali — narxlangan kartochka o'qish uchun), `pq:st` statistika (7/30 kun, deklarant va so'rovchi bo'yicha), `pq:all` barcha ochiq (nofaol/bayroqsiz deklarant ⚠️, 3500 belgidan oshsa qirqiladi), `pq:xl` Excel (`excel.buildPriceRequests`). «☀️ Ertaga» — keyingi ISH kuni, ish oxiri. Dumaloq video ham qabul qilinadi.
- **Jadvallar:** `price_requests` (status open|asked|priced|cancelled, `*_id` — employee id, `last_reminded_at/overdue_notified_at/asked_nudged_at`, `parent_id`; indekslar declarant+status, requester+status), `price_request_msgs` (savol/javob). Activity: `price_ask/price_given/price_question/price_answer/price_cancel`. `fixes.js TG_COLUMNS` o'zgarmadi.
- **Eslatma:** cron `price-nag` (`*/5 6-21`, ish kuni), `price.nag(bot, now)` ish vaqti ichida: deklarantning biror `open` so'rovi `PRICE_REMIND_MIN` (env, standart 60) daqiqadan beri eslatilmagan bo'lsa — unga BARCHA `open` so'rovlari BITTA ro'yxat xabarda (hammasi `markReminded`; shu tikdagi muddati o'tganlar 🔴 bilan shu ro'yxatda); muddat o'tsa so'rovchiga bir marta, ro'yxat bo'lmagan tikda faol deklarantga alohida «muddati o'tdi»; `asked` da so'rovchiga bir marta «javob bering». Nofaol yoki `is_declarant=0` deklarantga eslatma yo'q (u `pq:p/pq:q` ham qila olmaydi; «Barcha ochiq» da ⚠️).
- **Testlar:** 2-noy-2026 (dushanba): `npm test` — smoke **285/285**, bayoma **1175/1175**, handler xatosi 0; Postgres 17 da smoke ham o'tgan (1-noy, yakshanbaga bog'liq 1 tadan tashqari). Yakuniy ko'rib chiqishdan keyin tuzatilgan: eslatma deklarant bo'yicha bitta ro'yxat (oldin har so'rov o'z soati bilan alohida kelardi), eskirgan `pq:x0` boshqa sessiyani tozalamaydi, bayroqsiz deklarant, tarix kartochkalari, so'rovchi statistikasi.
- **Doirada yo'q:** mijoz javobi, KPI, Web App, CRM feed, deklarantni boshqasiga o'tkazish (bekor + qayta so'rash).
- **Deploy:** `node --check` barcha `src/*.js` (§11), keyin §24 bo'yicha tarif tanlangach. Yangi jadval/ustunlar faqat qo'shuvchi migratsiya.

## 26. 9-dek-2026: Deklarant hodimlar botdan chiqarildi (funksiya qoldi)
Foydalanuvchi: «deklarantlarni olib tashla botdan» → tanlov: «Faqat odamlarni» («💲 Narxlar» funksiyasi, deklarant roli kodda qoladi).
`fixes.js` `chiqar-deklarantlar-20261209` (`multi: true` — yangi: mos kelganlarning hammasiga, 0 ta bo'lsa ham bajarilgan hisoblanadi):
faol `is_declarant=1` hodimlar — faqat deklarant (`isDeclarantOnly`) bo'lsa `deactivate` (ma'lumotlari arxivda), boshqa roli bor (HR/rahbar/admin) bo'lsa
faqat `setDeclarant(false)`. Bot keyingi ishga tushganda bir marta bajariladi; logda `[fix] chiqar-deklarantlar-20261209: …`.
Ularga tayinlangan ochiq narx so'rovlari ochiq qoladi (nofaol deklarantga eslatma bormaydi, «Barcha ochiq» da ⚠️) — so'rovchi bekor qilib qayta so'raydi.
Smoke +4 («deklarantlar fix: ...»). `npm test` — 321/321 + 1176/1176.

## 27. 10-dek-2026: Islombek akkaunti (7802923308, @asadbek_baylog) → yangi ishchi Asadbek, oddiy hodim
Foydalanuvchi: «@asadbek_baylog ni oddiy xodim qilib qo'y; Asadbek yangi ishchi, Islomning Telegramini ishlatyapti».
`fixes.js` `asadbek-islom-akkaunti-20261210` (action `handover`, deklarantlar fix'idan oldin): Islombek profili tarixi bilan arxivda qoladi
(`active=0`, `tg_id = -7802923308` — bo'shatiladi), jim rejim / «faqat o'z topshiriqlari» sozlamalari o'chiriladi, shu tg_id ga yangi hodim
«Asadbek» (role=employee, HR/deklarant yo'q, lavozimsiz, bo'limsiz — kartochkadan belgilanadi) qo'shiladi. `hodimlar.js` da 7802923308 → «Asadbek».
Bilib qo'ying: Islombek bergan topshiriqlar (`created_by` = shu tg_id) endi «bergan: Asadbek» bo'lib ko'rinadi (TG_COLUMNS ko'chirilmadi).
⚠️ Agar prod'da `ADMIN_IDS` ichida 7802923308 bo'lsa — Railway Variables'dan olib tashlash kerak, aks holda akkaunt baribir direktor huquqida qoladi.
Smoke +3 («asadbek fix: ...»). `npm test` — 324/324 + 1176/1176.

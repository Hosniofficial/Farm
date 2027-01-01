# واجهة البرمجة (API) — لتطبيق Flutter والعملاء الآخرين

الخادم يقدم **REST** و**WebSocket** على نفس المنفذ، وكل المسارات تقبل/تُرجع JSON بترميز UTF-8 وواجهة عربية RTL.

العنوان الأساسي: `http://<host>:3000` و `ws://<host>:3000/ws?token=<token>`

## 1. المصادقة والجلسة

### `GET /api/catalog`
يُرجع كل البيانات الثابتة:
`gridSize`, `crops`, `animals`, `buildings`, `tools`, `levels`, `quests`, `weather`, `unlockOrder`,
`recipes` (9 وصفات مطبخ: مكونات، مدة تحضير، سعر بيع، خبرة)، `gifts` (7 هدايا قابلة للإرسال مع سعرها بالعملات).

### `POST /api/join`
الطلب: `{ "name": "اسم المزرعة", "token": "اختياري لاستعادة الحساب" }`
الاستجابة: `{ "token": "...", "player": {...}, "meta": {...} }`
احفظ `token` محلياً وأرسله في كل طلبات `/api/action` و`/api/player` وفي رابط WebSocket.

### `GET /api/player?token=...`
الاستجابة: `{ player, meta, leaderboard, chat }`

### `GET /api/farm/:playerId`
الاستجابة: `{ player, meta, leaderboard }` — تُستخدم لعرض مزرعة لاعب آخر (حتى دون WebSocket).

### `GET /api/meta` و `GET /api/leaderboard`
حالة العالم والترتيب (مرتب تنازلياً حسب `level` ثم `xp` ثم `farmValue`).

## 2. بنية كائن اللاعب `player`

```json
{
  "id": "p_...", "name": "مزرعة البسمة", "level": 3, "xp": 340,
  "coins": 820, "energy": 28, "maxEnergy": 45,
  "seeds": { "wheat": 4 }, "inventory": { "carrot": 3, "egg": 2 },
  "tiles": [ null, { "kind": "crop", "crop": "wheat", "progress": 21.4,
                     "wateredUntil": 1760000000000, "fertilizedUntil": 0,
                     "weed": false, "pest": false, "drought": false, "withered": false }, ... ],
  "animals": [ { "id": "a_...", "type": "chicken", "tile": 27,
                 "hunger": 74, "state": "idle", "productProgress": 40,
                 "productReady": false, "lastActionAt": 1760000000000 } ],
  "buildings": [ { "id": "b_...", "type": "beehive", "tile": 28,
                   "productProgress": 90, "productReady": true, "builtAt": 1760000000000 } ],
  "quests": {}, "stats": {}, "friends": [], "notifications": [],
  "mail": [ { "id": "mail_...", "fromId": "p_...", "fromName": "صديق", "type": "gift",
              "giftId": "wheat_seeds", "icon": "🌱", "name": "بذور قمح", "text": "أرسل لك ...",
              "at": 1760000000000, "claimed": false } ],
  "crafts": [ { "id": "c_...", "recipe": "bread", "progress": 30, "time": 55,
                "status": "cooking", "startedAt": 1760000000000 } ],
  "visitLog": [ { "id": "v_...", "name": "اسم المزرعة", "playerId": "p_...",
                  "at": 1760000000000, "kind": "visit" } ]
}
```

حقول `stats` المُحتسبة: `harvests`, `waters`, `plants`, `till`, `animalsBought`,
`beehivesBuilt`, `visits`, `steals`, `helped`, `coinsEarned`, `stolenFrom`, `collected`,
`giftsSent`, `craftsDone`, `feeds`, `unlocks`.

- **التوجيهات**: كل استجابة إجراء تتضمن `tutorial: { step, max, advanced }` (10 خطوات من الحرث حتى الطبخ)؛
  الحقل `player.tutorial.step` يصل مع كل تحديث. الحساب: `tutorialStepFor` في الخادم.
- **الأنيمشن بإطارات حقيقية**: `/assets/frames/cow_0..7` و `alpaca_0..7` و `alpaca_shorn_0..3`
  (مشية 0-3، وقوف 4، شبعان 5، أكل 6-7) و `/assets/frames/trough_stage_0..3` (امتلاء المعلف) و
  `/assets/fx/milk_0..4` (رذاذ الحليب عند الجمع). الألبكة تعيد نمو صوفها بعد 90 ثانية (`shornUntil`).
`tiles` طوله 64 (`row * 8 + col`). قيمة الخلية:
- `null` = عشب/مقفلة، `{kind:'soil'}` = محروثة، `{kind:'crop'}` = زرع، `{kind:'animal', animalId}` = حيوان، `{kind:'building', buildingId}` = مبنى.

## 3. الإجراءات `POST /api/action` أو رسالة WebSocket `action`

كل إجراء يأخذ `{ "token": "...", "ownerId": "<معرّف صاحب المزرعة أو لا شيء لمزرعتك>", "action": "..." }`.

| الإجراء | الحقول الإضافية |
|---|---|
| `till` | `tile` |
| `unlockPlot` | `tile` |
| `plant` | `tile`, `crop` |
| `water` | `tile` (يعمل في مزرعة الجار كمساعدة) |
| `fertilize` | `tile` |
| `cure` | `tile` (يعمل كمساعدة) |
| `harvest` | `tile` (حصاد أو سرقة حسب `ownerId`) |
| `clear` | `tile` |
| `feed` | `animalId` (يعمل كمساعدة) |
| `collect` | `animalId` أو `buildingId` |
| `buy` | `kind`: `seed` \| `tool` \| `animal` \| `building`، `id`، `qty`، `tile` للحيوان/المبنى |
| `sell` | `item`, `qty` أو `all: true` |
| `claimQuest` | `questId` |
| `rename` | `name` |
| `chat` | `text` |
| `visit` | `ownerId` = معرّف المزرعة المُزارَة (يسجّل الزيارة في `visitLog`) |
| `craft` | `recipeId` (حتى 3 أفران متزامنة، تحتاج مكونات الوصفة في `inventory`) |
| `collectCraft` | `craftId` (بعد اكتمال `status: 'ready'`) |
| `cancelCraft` | `craftId` (أثناء `cooking`، تُسترد المكونات) |
| `addFriend` | `targetId` |
| `removeFriend` | `targetId` |
| `sendGift` | `toId`, `giftId` (يُخصم سعر الهدية، تصل عبر `mail` للهدف) |
| `claimMail` | `mailId` (يُنقل محتوى الهدية إلى `seeds`/`inventory`) |
| `sellAnimal` | `animalId` (يُسترد 40% من سعره) |
| `moveBuilding` | `buildingId`, `tile` (بلاطة مفتوحة فارغة — تخصيص المدينة) |
| `removeBuilding` | `buildingId` (يُسترد 40% من السعر) |
| `moveAnimal` | `animalId`, `tile` |

الاستجابة: `{ ok, message, leveledUp, fx: {type,tile,label}, sound, ownerId }` أو `{ ok:false, message }` عند الخطأ.

## 4. بروتوكول WebSocket `/ws?token=...`

رسائل من الخادم:
- `welcome`: `{ type:'welcome', meta, leaderboard, chat }`
- `farm`: `{ type:'farm', ownerId, player, meta, leaderboard, chat }` بعد الاشتراك
- `farm_update`: `{ type:'farm_update', ownerId, player, meta }` عند أي تغيير في المزرعة
- `action_result`: نتيجة الإجراء مع `requestId`
- `meta`: `{ type:'meta', meta }` كل 5 ثوانٍ
- `weather`: `{ type:'weather', meta, toast }`
- `leaderboard`: `{ type:'leaderboard', list }`
- `chat`: `{ type:'chat', message }`

رسائل من العميل:
- `{ "type": "subscribe", "ownerId": "p_..." }` — للاشتراك في مزرعة (العودة لمزرعتك: أرسل معرّف لاعبك)
- `{ "type": "action", "requestId": 1, ...حقول الإجراء }`
- `{ "type": "ping" }`

## 5. ملاحظات لتطبيق Flutter

- استخدم `unlockOrder.slice(0, levelInfo(xp).unlockedPlots)` لمعرفة القطع المفتوحة.
- احسب نضج المحصول محلياً كـ `progress / crops[ crop ].growTime >= 1`، وحالة الجوع `hunger < 35`، وجاهزية الإنتاج `productReady === true` لتشغيل الحركات والأصوات دون انتظار الخادم.
- أرسل `subscribe` مجدداً عند عودة التطبيق من الخلفية، واستخدم `/api/player` كـ fallback عند انقطاع WebSocket.
- الترتيب يُعرض دائماً كما يرد من `leaderboard` دون إعادة ترتيب محلية.
- **المطبخ**: اعرض شريط تقدم لكل عنصر في `crafts` بحسب `progress/time`، وزر استلام عند `status === 'ready'` وزر إلغاء أثناء `cooking`؛ حد الأفران 3.
- **الأصدقاء والهدايا**: استخدم `friends` لقائمة الأصدقاء، وقائمة اللاعبين من `leaderboard` للاقتراح؛ أرسل الهدية بـ `sendGift` ثم استلمها من `mail` بـ `claimMail`. عدّ شارة البريد بـ `mail.filter(m => !m.claimed).length`.
- **الزيارات**: عند فتح مزرعة غيرك أرسل الإجراء `visit` بـ `ownerId` حتى يُسجّل في السجل، وأوقف أدوات التعديل (حرث/زراعة/بناء) واترك أدوات المساعدة (سقي، إطعام، علاج).
- **الإحصائيات**: اعتمد على حقول `stats` أعلاه مع `visitLog` لصفحة «إحصائياتي».

## 6. الأصول المرئية (صور PNG مشتركة مع تطبيق Flutter)

الخادم يخدم صور الأصول المولّدة من نفس المجلد `public/assets/`، ويعيد استخدامها تطبيق Flutter كما هي:

| المسار | المحتوى |
|---|---|
| `/assets/animals/{chicken,duck,rabbit,sheep,goat,cow,pig}.png` | صورة كل حيوان، خلفية شفافة، 256px ارتفاعاً |
| `/assets/buildings/{coop,pond,hutch,sheepfold,goatshed,cowbarn,pigsty,trough,lake,bakery,jamfactory,dairy,textilemill,greenhouse,gazebo,flowerarch,lamppost,bench}.png` | مساكن الحيوانات + المعلف + البحيرة + 5 مصانع + ديكورات (شرفة، قوس زهور، منارة، مقعد)، خلفية شفافة ~320px؛ `stonepath` يُرسم متجهياً |
| `/assets/products/{egg,milk,wool,honey,truffle}.png` | أيقونات منتجات الجمع (بيض/لبن/صوف/عسل/كمأة)، 128px؛ `duck_egg`/`goat_milk`/`fur` تعيد استخدام صور egg/milk/wool |
| `/assets/farm-backdrop.png`, `/assets/logo-emblem.png` | الخلفية والشعار |

- المباني الجديدة في `buildings`: `coop, pond, hutch, sheepfold, goatshed, cowbarn, pigsty, trough` (مساكن + معلف)، مصانع `bakery, jamfactory, dairy, textilemill, greenhouse` مع `factoryBonus` (بونص سعر بيع للمنتجات المطبوخة، أو `growthBonus` لنمو المحاصيل)، وديكورات `lake, gazebo, flowerarch, lamppost, bench, stonepath`. لكل مبنى `category` واحدة من `housing|factory|decor|utility` لتصفية المتجر.
- **التوسعات**: تكلفة فتح القطعة من `plotUnlockCost` تتدرج تصاعدياً (وحدة 55 → 85 بعد 20 قطعة → 120 بعد 32 مع رسوم إضافية)؛ العميل يعرض لافتة بتكلفة التوسعات الأربع التالية على الخريطة، وشكل الجزيرة يزدان بأشجار/شجيرات/أزهار/سور حجري/برج مراقبة مع كل مرحلة توسعة (5 مراحل).
- حرّك الحركة فوق الصورة: تمايل/تجوال/انعكاس اتجاه حسب `state` و`hunger`، وفقاعة المنتج عند `productReady` (ترسم صورة المنتج من `/assets/products/`)، وشريط الجوع تحت 65، و🍽️/❤️/فتات الأكل كما في عميل الويب المرجعي.
- صورة الحيوان تُرسم بارتفاع ~52px والعمود بخط القاعدة أسفل البلاطة؛ المبنى بارتفاع ~72px.
- المحاصيل تبقى رسوم متجهية متحركة متعددة المراحل (لا صور ثابتة) للحفاظ على مراحل النمو المتدرجة.

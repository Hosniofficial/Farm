/// النوافذ السفلية: متجر، مخزن، مطبخ، ترتيب، بريد، أصدقاء، مهام، دردشة، إحصائيات
import 'package:flutter/material.dart';

import '../models/farm_models.dart';
import '../state/game_state.dart';

void _sheet(BuildContext ctx, String title, Widget body, {double? height}) {
  showModalBottomSheet(
    context: ctx,
    isScrollControlled: true,
    backgroundColor: const Color(0xFFFFF6E0),
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(18))),
    builder: (ctx) => Directionality(
      textDirection: TextDirection.rtl,
      child: SizedBox(
        height: height ?? MediaQuery.of(ctx).size.height * 0.7,
        child: Column(children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFF6D4520),
              borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
            ),
            child: Row(children: [
              Text(title, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16)),
              const Spacer(),
              IconButton(icon: const Icon(Icons.close, color: Colors.white, size: 20), onPressed: () => Navigator.pop(ctx)),
            ]),
          ),
          Expanded(child: body),
        ]),
      ),
    ),
  );
}

Widget _assetIcon(GameState g, String kind, String id, String fallbackIcon, {double size = 44}) {
  final img = g.sprite(kind, id);
  if (img != null) {
    return SizedBox(width: size, height: size, child: RawImage(image: img, fit: BoxFit.contain));
  }
  return Text(fallbackIcon, style: TextStyle(fontSize: size * 0.75));
}

// ===== المتجر =====
Future<void> showShopPanel(BuildContext ctx, GameState g) => _sheet(ctx, '🛒 متجر المزرعة', DefaultTabController(
  length: 3,
  child: Column(children: [
    const TabBar(indicatorColor: Color(0xFF2F7A20), labelColor: Color(0xFF3D2415), tabs: [
      Tab(text: '🌱 بذور'), Tab(text: '🐄 حيوانات'), Tab(text: '🏠 مباني'),
    ]),
    Expanded(child: TabBarView(children: [
      _seedsTab(ctx, g),
      _animalsTab(ctx, g),
      _buildingsTab(ctx, g),
    ])),
  ]),
));

Widget _seedsTab(BuildContext ctx, GameState g) => ListView(
  children: [
    for (final c in g.catalog?.crops.values ?? const <CropDef>[])
      _card(
        leading: Text(c.icon, style: const TextStyle(fontSize: 26)),
        title: 'بذور ${c.name}',
        subtitle: 'تنمو ${c.growTime}ث • بيع ${c.sellPrice}🪙 • مستوى ${c.level}',
        price: c.seedPrice,
        locked: (g.player?.level ?? 1) < c.level,
        action: 'اشترِ',
        onTap: () => g.doAction({'action': 'buy', 'kind': 'seed', 'id': c.id, 'qty': 1}).then((_) => Navigator.pop(ctx)),
        onPlant: () { g.setSelectedSeed(c.id); Navigator.pop(ctx); },
      ),
  ],
);

Widget _animalsTab(BuildContext ctx, GameState g) => ListView(
  children: [
    const Padding(padding: EdgeInsets.all(10), child: Text('اختر الحيوان ثم اضغط بلاطة فارغة لوضعه')), 
    for (final a in g.catalog?.animals.values ?? const <AnimalDef>[])
      _card(
        leading: _assetIcon(g, 'animals', a.id, a.icon, size: 40),
        title: a.name,
        subtitle: 'تنتج ${a.productIcon} ${a.productName} (${a.productPrice}🪙) • مستوى ${a.level}',
        price: a.price,
        locked: (g.player?.level ?? 1) < a.level,
        action: 'اشترِ وضَع',
        onTap: () { g.setPendingPlace('a:${a.id}'); Navigator.pop(ctx); },
      ),
  ],
);

Widget _buildingsTab(BuildContext ctx, GameState g) => ListView(
  children: [
    for (final b in g.catalog?.buildings.values ?? const <BuildingDef>[])
      _card(
        leading: _assetIcon(g, 'buildings', b.id, b.icon, size: 40),
        title: b.name,
        subtitle: '${b.desc} • مستوى ${b.level}',
        price: b.price,
        locked: (g.player?.level ?? 1) < b.level,
        action: 'ابنِ',
        onTap: () { g.setPendingPlace('b:${b.id}'); Navigator.pop(ctx); },
      ),
  ],
);

Widget _card({
  required Widget leading,
  required String title,
  required String subtitle,
  required int price,
  required bool locked,
  required String action,
  required VoidCallback onTap,
  VoidCallback? onPlant,
}) => Container(
  margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
  padding: const EdgeInsets.all(10),
  decoration: BoxDecoration(
    color: Colors.white,
    borderRadius: BorderRadius.circular(12),
    border: Border.all(color: const Color(0xFFE3D1A5)),
  ),
  child: Row(children: [
    leading,
    const SizedBox(width: 10),
    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(title, style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF3D2415))),
      Text(subtitle, style: const TextStyle(fontSize: 11, color: Color(0xFF7A5229))),
      Text('$price 🪙', style: const TextStyle(fontSize: 12, color: Color(0xFF2F7A20), fontWeight: FontWeight.bold)),
    ])),
    if (!locked) FilledButton(onPressed: onTap, style: FilledButton.styleFrom(backgroundColor: const Color(0xFF2F7A20)), child: Text(action)),
    if (locked) const Chip(label: Text('مقفل 🔒'), backgroundColor: Color(0xFFEDE3CC)),
  ]),
);

// ===== المخزن =====
Future<void> showWarehousePanel(BuildContext ctx, GameState g) {
  final p = g.player;
  final inv = (p?.inventory ?? const <String, int>{}).entries.where((e) => e.value > 0).toList();
  return _sheet(ctx, '🧺 مخزن المزرعة', ListView(children: [
    if (inv.isEmpty) const Padding(padding: EdgeInsets.all(20), child: Text('المخزن فارغ — احصد محاصيلك واجمع منتجاتك!')),
    for (final e in inv)
      ListTile(
        title: Text('${productName(g, e.key)} ×${e.value}'),
        subtitle: Text(priceOf(g, e.key) > 0 ? '${priceOf(g, e.key)} 🪙 للوحدة' : 'أداة/مستلزم'),
        trailing: priceOf(g, e.key) > 0
            ? Row(mainAxisSize: MainAxisSize.min, children: [
                OutlinedButton(onPressed: () => g.doAction({'action': 'sell', 'item': e.key, 'qty': 1}), child: const Text('بيع 1')),
                const SizedBox(width: 6),
                OutlinedButton(onPressed: () => g.doAction({'action': 'sell', 'item': e.key, 'qty': e.value}), child: const Text('بيع الكل')),
              ])
            : null,
      ),
  ]));
}

String productName(GameState g, String id) {
  final c = g.catalog;
  if (c == null) return id;
  if (c.crops[id] != null) return c.crops[id]!.name;
  if (c.animals[id] != null) return c.animals[id]!.productName;
  const names = {
    'egg': 'بيضة', 'duck_egg': 'بيض بطة', 'milk': 'لبن', 'goat_milk': 'لبن الماعز',
    'wool': 'صوف', 'fur': 'فرو', 'honey': 'عسل', 'truffle': 'كمأة',
    'feed': 'علف', 'fertilizer': 'سماد', 'pesticide': 'دواء', 'bouquet': 'باقة زهور',
  };
  return names[id] ?? id;
}

int priceOf(GameState g, String id) {
  final c = g.catalog;
  if (c == null) return 0;
  if (c.crops[id] != null) return c.crops[id]!.sellPrice;
  for (final a in c.animals.values) { if (a.product == id) return a.productPrice; }
  for (final b in c.buildings.values) { if (b.product == id && b.productPrice != null) return b.productPrice!; }
  return 0;
}

// ===== المطبخ =====
Future<void> showKitchenPanel(BuildContext ctx, GameState g) => _sheet(ctx, '🍳 مطبخ المزرعة', ListView(children: [
  if (g.player!.crafts.isNotEmpty)
    for (final c in g.player!.crafts)
      ListTile(
        leading: Text(c.status == 'ready' ? '✅' : '⏳', style: const TextStyle(fontSize: 22)),
        title: Text(c.recipe),
        subtitle: LinearProgressIndicator(value: (c.progress / c.time).clamp(0.0, 1.0), color: const Color(0xFFF3C13A), backgroundColor: const Color(0xFFEDE3CC)),
        trailing: c.status == 'ready'
            ? OutlinedButton(onPressed: () => g.doAction({'action': 'collectCraft', 'craftId': c.id}), child: const Text('استلام'))
            : OutlinedButton(onPressed: () => g.doAction({'action': 'cancelCraft', 'craftId': c.id}), child: const Text('إلغاء')),
      ),
  for (final r in _recipes(g))
    _card(
      leading: Text(r.$1, style: const TextStyle(fontSize: 26)),
      title: r.$2,
      subtitle: r.$3,
      price: 0,
      locked: false,
      action: 'اطبخ',
      onTap: () => g.doAction({'action': 'craft', 'recipeId': r.$4}).then((_) => Navigator.pop(ctx)),
    ),
]));

List<(String, String, String, String)> _recipes(GameState g) => const [
  ('🍞', 'خبز القمح', '3 قمح → خبز 55ث', 'bread'),
  ('🌾', 'علف مركّز', '2 قمح + جزر → 3 أعلاف', 'fodder'),
  ('✨', 'سماد طبيعي', '2 جزر + ملفوف → 3 سماد', 'compost'),
  ('🍰', 'كعكة العسل', 'عسل + قمح + بيضة', 'honeycake'),
  ('🍓', 'مربى الفراولة', '2 فراولة + عسل', 'jam'),
  ('🧀', 'جبن البقر', '2 لبن → جبن فاخر', 'cheese'),
  ('🍹', 'عصير البطيخ', 'بطيخ + عسل', 'juice'),
  ('🧣', 'وشاح الصوف', '2 صوف', 'woolscarf'),
  ('🥧', 'فطيرة التفاح', '2 تفاح + قمح + بيضة', 'applepie'),
];

// ===== لوحة المتصدرين =====
Future<void> showLeaderboardPanel(BuildContext ctx, GameState g) => _sheet(ctx, '🏆 لوحة المتصدرين', ListView(children: [
  for (int i = 0; i < g.leaderboard.length; i++)
    ListTile(
      leading: Text(i == 0 ? '🥇' : i == 1 ? '🥈' : i == 2 ? '🥉' : '#${i + 1}'),
      title: Text('${g.leaderboard[i].name} — ${g.leaderboard[i].title}'),
      subtitle: Text('مستوى ${g.leaderboard[i].level} • ${g.leaderboard[i].xp} خبرة • قيمة ${g.leaderboard[i].farmValue}'),
      trailing: g.player != null && g.leaderboard[i].id != g.player!.id
          ? Row(mainAxisSize: MainAxisSize.min, children: [
              OutlinedButton(onPressed: () { Navigator.pop(ctx); g.visit(g.leaderboard[i].id); }, child: const Text('👁️ زيارة')),
            ])
          : const Chip(label: Text('أنت')),
    ),
]));

// ===== البريد =====
Future<void> showMailPanel(BuildContext ctx, GameState g) => _sheet(ctx, '📬 بريد المزرعة', ListView(children: [
  if ((g.player?.mail ?? const <MailItem>[]).isEmpty)
    const Padding(padding: EdgeInsets.all(20), child: Text('لا رسائل — أرسل هدية لصديق وستصلك الردود!')),
  for (final m in g.player?.mail ?? const <MailItem>[])
    ListTile(
      leading: Text(m.claimed ? '📭' : '🎁', style: const TextStyle(fontSize: 22)),
      title: Text(m.text),
      subtitle: Text('من ${m.fromName}'),
      trailing: !m.claimed
          ? FilledButton(onPressed: () => g.doAction({'action': 'claimMail', 'mailId': m.id}), style: FilledButton.styleFrom(backgroundColor: const Color(0xFF2F7A20)), child: const Text('استلام'))
          : const Chip(label: Text('استُلمت')),
    ),
]));

// ===== الأصدقاء =====
Future<void> showFriendsPanel(BuildContext ctx, GameState g) {
  final friends = g.player?.friends ?? const <String>[];
  final suggestions = g.leaderboard.where((e) => e.id != g.player?.id && !friends.contains(e.id)).take(10).toList();
  final giftChoices = const [
    ('wheat_seeds', '🌱', 'بذور قمح', 30), ('feed', '🌾', 'علف', 30), ('flowers', '💐', 'باقة زهور', 45), ('honey', '🍯', 'عسل', 120),
  ];
  return _sheet(ctx, '💚 الأصدقاء والهدايا', ListView(children: [
    const Padding(padding: EdgeInsets.all(10), child: Text('أصدقائي', style: TextStyle(fontWeight: FontWeight.bold))),
    if (friends.isEmpty) const Padding(padding: EdgeInsets.symmetric(horizontal: 16), child: Text('لا أصدقاء بعد — أضف من الاقتراحات أدناه')),
    for (final id in friends)
      ...g.leaderboard.where((e) => e.id == id).map((e) => ListTile(
        title: Text(e.name),
        subtitle: Text('مستوى ${e.level}'),
        trailing: Row(mainAxisSize: MainAxisSize.min, children: [
          OutlinedButton(onPressed: () { Navigator.pop(ctx); g.visit(e.id); }, child: const Text('👁️')),
          const SizedBox(width: 6),
          OutlinedButton(
            onPressed: () => _giftDialog(ctx, g, e.id, e.name, giftChoices),
            child: const Text('🎁'),
          ),
        ]),
      )),
    const Padding(padding: EdgeInsets.all(10), child: Text('اقتراحات للاعبين', style: TextStyle(fontWeight: FontWeight.bold))),
    for (final e in suggestions)
      ListTile(
        title: Text(e.name),
        subtitle: Text('مستوى ${e.level} — ${e.title}'),
        trailing: OutlinedButton(
          onPressed: () => g.doAction({'action': 'addFriend', 'targetId': e.id}),
          child: const Text('💚 إضافة'),
        ),
      ),
  ]));
}

Future<void> _giftDialog(BuildContext ctx, GameState g, String toId, String name, List<(String, String, String, int)> gifts) {
  return showDialog(context: ctx, builder: (ctx) => Directionality(
    textDirection: TextDirection.rtl,
    child: AlertDialog(
      title: Text('إرسال هدية إلى $name'),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        for (final gf in gifts)
          ListTile(
            leading: Text(gf.$2, style: const TextStyle(fontSize: 22)),
            title: Text(gf.$3),
            subtitle: Text('${gf.$4} 🪙'),
            onTap: () {
              Navigator.pop(ctx);
              g.doAction({'action': 'sendGift', 'toId': toId, 'giftId': gf.$1});
            },
          ),
      ]),
      actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء'))],
    ),
  ));
}

// ===== المهام =====
Future<void> showQuestsPanel(BuildContext ctx, GameState g) => _sheet(ctx, '📜 المهام', ListView(children: [
  for (final q in g.catalog?.quests ?? const <QuestDef>[])
    Builder(builder: (ctx) {
      final prog = g.player?.quests[q.id];
      final done = (prog?.progress ?? 0) >= q.target;
      return ListTile(
        leading: Text(q.icon, style: const TextStyle(fontSize: 22)),
        title: Text('${q.name} (${prog?.progress ?? 0}/${q.target})'),
        subtitle: LinearProgressIndicator(value: ((prog?.progress ?? 0) / q.target).clamp(0.0, 1.0), color: const Color(0xFFF3C13A), backgroundColor: const Color(0xFFEDE3CC)),
        trailing: done && !(prog?.claimed ?? false)
            ? FilledButton(onPressed: () => g.doAction({'action': 'claimQuest', 'questId': q.id}), style: FilledButton.styleFrom(backgroundColor: const Color(0xFF2F7A20)), child: Text('استلم ${q.rewardCoins}🪙'))
            : prog?.claimed == true ? const Chip(label: Text('تم')) : Text('${q.rewardCoins}🪙 +${q.rewardXp}xp'),
      );
    }),
]));

// ===== الدردشة =====
Future<void> showChatPanel(BuildContext ctx, GameState g) {
  final controller = TextEditingController();
  return _sheet(ctx, '💬 دردشة المزارعين', Column(children: [
    Expanded(
      child: ListView.builder(
        reverse: true,
        itemCount: g.chat.length,
        itemBuilder: (ctx, i) => ListTile(
          dense: true,
          title: Text('${g.chat[i].name}: ${g.chat[i].text}'),
          subtitle: Text(DateTime.fromMillisecondsSinceEpoch(g.chat[i].at).toLocal().toString().substring(11, 16), style: const TextStyle(fontSize: 10)),
        ),
      ),
    ),
    Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
      child: Row(children: [
        Expanded(child: TextField(
          controller: controller,
          decoration: const InputDecoration(hintText: 'اكتب رسالة...', contentPadding: EdgeInsets.symmetric(horizontal: 12)),
          onSubmitted: (v) { g.sendChat(v); controller.clear(); },
        )),
        IconButton(icon: const Icon(Icons.send, color: Color(0xFF2F7A20)), onPressed: () { g.sendChat(controller.text); controller.clear(); }),
      ]),
    ),
  ]));
}

// ===== الإحصائيات =====
Future<void> showStatsPanel(BuildContext ctx, GameState g) {
  final s = g.player?.stats ?? const <String, num>{};
  final rows = [
    ['🌾 إجمالي الحصاد', '${s['harvests'] ?? 0}'],
    ['💧 مرات السقي', '${s['waters'] ?? 0}'],
    ['🌱 البذور المزروعة', '${s['plants'] ?? 0}'],
    ['🥷 عمليات السرقة', '${s['steals'] ?? 0}'],
    ['🤝 مرات المساعدة', '${s['helped'] ?? 0}'],
    ['🐕 محاولات السرقة منك', '${s['stolenFrom'] ?? 0}'],
    ['🎁 الهدايا المرسلة', '${s['giftsSent'] ?? 0}'],
    ['🍳 وصفات أُنجزت', '${s['craftsDone'] ?? 0}'],
    ['🐄 حيواناتك', '${g.player?.animals.length ?? 0}'],
    ['🏠 مبانيك', '${g.player?.buildings.length ?? 0}'],
  ];
  return _sheet(ctx, '📊 إحصائياتي', ListView(children: [
    for (final r in rows)
      ListTile(dense: true, title: Text(r[0]), trailing: Text(r[1], style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF2F7A20)))),
    const Padding(padding: EdgeInsets.all(10), child: Text('🕒 سجل الزيارات', style: TextStyle(fontWeight: FontWeight.bold))),
    for (final v in (g.player?.visitLog ?? const <ChatMsg>[]).take(10))
      ListTile(dense: true, leading: const Text('👁️'), title: Text('زرت مزرعة ${v.name}')),
  ]));
}

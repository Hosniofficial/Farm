/// نماذج بيانات اللعبة — تطابق عقود docs/API.md تماماً
library;

import 'dart:ui' show Color;

String _s(v, [String fb = '']) => v is String ? v : fb;
int _i(v, [int fb = 0]) => v is num ? v.toInt() : fb;
double _d(v, [double fb = 0]) => v is num ? v.toDouble() : fb;
bool _b(v, [bool fb = false]) => v is bool ? v : fb;
Map<String, dynamic> _m(v) => v is Map<String, dynamic> ? v : <String, dynamic>{};
List<dynamic> _l(v) => v is List ? v : const [];

Color hexColor(String hex) {
  var h = hex.replaceFirst('#', '');
  if (h.length == 6) h = 'FF$h';
  return Color(int.tryParse(h, radix: 16) ?? 0xFF4EA938);
}

class LevelInfo {
  final int level;
  final String title;
  final int unlockedPlots;
  final double progress;
  LevelInfo(this.level, this.title, this.unlockedPlots, this.progress);
}

class Catalog {
  final Map<String, CropDef> crops;
  final Map<String, AnimalDef> animals;
  final Map<String, BuildingDef> buildings;
  final List<LevelDef> levels;
  final List<int> unlockOrder;
  final List<QuestDef> quests;

  Catalog({
    required this.crops,
    required this.animals,
    required this.buildings,
    required this.levels,
    required this.unlockOrder,
    required this.quests,
  });

  factory Catalog.fromJson(Map<String, dynamic> j) => Catalog(
        crops: _m(j['crops']).map((k, v) => MapEntry(k, CropDef.fromJson(_m(v)))),
        animals: _m(j['animals']).map((k, v) => MapEntry(k, AnimalDef.fromJson(_m(v)))),
        buildings: _m(j['buildings']).map((k, v) => MapEntry(k, BuildingDef.fromJson(_m(v)))),
        levels: _l(j['levels']).map((v) => LevelDef.fromJson(_m(v))).toList(),
        unlockOrder: _l(j['unlockOrder']).map((v) => _i(v)).toList(),
        quests: _l(j['quests']).map((v) => QuestDef.fromJson(_m(v))).toList(),
      );

  LevelInfo levelInfo(int xp) {
    var current = levels.first;
    for (final l in levels) {
      if (xp >= l.xp) current = l;
    }
    LevelDef? next;
    for (final l in levels) {
      if (l.level == current.level + 1) next = l;
    }
    final prog = next == null ? 1.0 : ((xp - current.xp) / (next.xp - current.xp)).clamp(0.0, 1.0);
    return LevelInfo(current.level, current.title, current.plots, prog);
  }
}

class CropDef {
  final String id, name, icon, color, accent;
  final int level, seedPrice, sellPrice, xp, growTime, stages;
  final bool regrow;
  CropDef({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
    required this.accent,
    required this.level,
    required this.seedPrice,
    required this.sellPrice,
    required this.xp,
    required this.growTime,
    required this.stages,
    required this.regrow,
  });
  factory CropDef.fromJson(Map<String, dynamic> j) => CropDef(
        id: _s(j['id']),
        name: _s(j['name']),
        icon: _s(j['icon']),
        color: _s(j['color'], '#4ea938'),
        accent: _s(j['accent'], '#74c84a'),
        level: _i(j['level']),
        seedPrice: _i(j['seedPrice']),
        sellPrice: _i(j['sellPrice']),
        xp: _i(j['xp']),
        growTime: _i(j['growTime']),
        stages: _i(j['stages'], 4),
        regrow: _b(j['regrow']),
      );
}

class AnimalDef {
  final String id, name, icon, product, productName, productIcon, sound;
  final int level, price, productPrice, productTime, xp;
  AnimalDef({
    required this.id,
    required this.name,
    required this.icon,
    required this.product,
    required this.productName,
    required this.productIcon,
    required this.sound,
    required this.level,
    required this.price,
    required this.productPrice,
    required this.productTime,
    required this.xp,
  });
  factory AnimalDef.fromJson(Map<String, dynamic> j) => AnimalDef(
        id: _s(j['id']),
        name: _s(j['name']),
        icon: _s(j['icon']),
        product: _s(j['product']),
        productName: _s(j['productName']),
        productIcon: _s(j['productIcon']),
        sound: _s(j['sound']),
        level: _i(j['level']),
        price: _i(j['price']),
        productPrice: _i(j['productPrice']),
        productTime: _i(j['productTime']),
        xp: _i(j['xp']),
      );
}

class BuildingDef {
  final String id, name, icon, desc, category, bonus;
  final int level, price, xp;
  final String? product;
  final String? productIcon;
  final int? productPrice;
  final int? productTime;
  BuildingDef({
    required this.id,
    required this.name,
    required this.icon,
    required this.desc,
    required this.category,
    required this.bonus,
    required this.level,
    required this.price,
    required this.xp,
    this.product,
    this.productIcon,
    this.productPrice,
    this.productTime,
  });
  factory BuildingDef.fromJson(Map<String, dynamic> j) => BuildingDef(
        id: _s(j['id']),
        name: _s(j['name']),
        icon: _s(j['icon']),
        desc: _s(j['desc']),
        category: _s(j['category'], 'utility'),
        bonus: _s(j['bonus']),
        level: _i(j['level']),
        price: _i(j['price']),
        xp: _i(j['xp']),
        product: j['product'] as String?,
        productIcon: j['productIcon'] as String?,
        productPrice: j['productPrice'] is num ? _i(j['productPrice']) : null,
        productTime: j['productTime'] is num ? _i(j['productTime']) : null,
      );
}

class LevelDef {
  final int level, xp, plots;
  final String title;
  LevelDef({required this.level, required this.xp, required this.plots, required this.title});
  factory LevelDef.fromJson(Map<String, dynamic> j) =>
      LevelDef(level: _i(j['level']), xp: _i(j['xp']), plots: _i(j['plots']), title: _s(j['title']));
}

class QuestDef {
  final String id, name, icon, kind;
  final int target, rewardCoins, rewardXp;
  QuestDef({
    required this.id,
    required this.name,
    required this.icon,
    required this.kind,
    required this.target,
    required this.rewardCoins,
    required this.rewardXp,
  });
  factory QuestDef.fromJson(Map<String, dynamic> j) => QuestDef(
        id: _s(j['id']),
        name: _s(j['name']),
        icon: _s(j['icon']),
        kind: _s(j['kind']),
        target: _i(j['target']),
        rewardCoins: _i(j['rewardCoins']),
        rewardXp: _i(j['rewardXp']),
      );
}

class TileData {
  final String kind;
  final String? crop, animalId, buildingId;
  final double progress;
  final int wateredUntil;
  final bool weed, pest, drought, withered;
  TileData({
    required this.kind,
    this.crop,
    this.animalId,
    this.buildingId,
    this.progress = 0,
    this.wateredUntil = 0,
    this.weed = false,
    this.pest = false,
    this.drought = false,
    this.withered = false,
  });
  factory TileData.fromJson(Map<String, dynamic> j) => TileData(
        kind: _s(j['kind']),
        crop: j['crop'] as String?,
        animalId: j['animalId'] as String?,
        buildingId: (j['buildingId'] ?? j['instanceId']) as String?,
        progress: _d(j['progress']),
        wateredUntil: _i(j['wateredUntil']),
        weed: _b(j['weed']),
        pest: _b(j['pest']),
        drought: _b(j['drought']),
        withered: _b(j['withered']),
      );
}

class Animal {
  final String id, type, state;
  final int tile, hunger, lastActionAt;
  final double productProgress;
  final bool productReady;
  Animal({
    required this.id,
    required this.type,
    required this.state,
    required this.tile,
    required this.hunger,
    required this.productProgress,
    required this.productReady,
    required this.lastActionAt,
  });
  factory Animal.fromJson(Map<String, dynamic> j) => Animal(
        id: _s(j['id']),
        type: _s(j['type']),
        state: _s(j['state'], 'idle'),
        tile: _i(j['tile']),
        hunger: _i(j['hunger'], 80),
        productProgress: _d(j['productProgress']),
        productReady: _b(j['productReady']),
        lastActionAt: _i(j['lastActionAt']),
      );
}

class Building {
  final String id, type;
  final int tile;
  final double productProgress;
  final bool productReady;
  Building({
    required this.id,
    required this.type,
    required this.tile,
    required this.productProgress,
    required this.productReady,
  });
  factory Building.fromJson(Map<String, dynamic> j) => Building(
        id: _s(j['id']),
        type: _s(j['type']),
        tile: _i(j['tile']),
        productProgress: _d(j['productProgress']),
        productReady: _b(j['productReady']),
      );
}

class MailItem {
  final String id, fromId, fromName, type, giftId, icon, name, text;
  final bool claimed;
  final int at;
  MailItem({
    required this.id,
    required this.fromId,
    required this.fromName,
    required this.type,
    required this.giftId,
    required this.icon,
    required this.name,
    required this.text,
    required this.claimed,
    required this.at,
  });
  factory MailItem.fromJson(Map<String, dynamic> j) => MailItem(
        id: _s(j['id']),
        fromId: _s(j['fromId']),
        fromName: _s(j['fromName']),
        type: _s(j['type'], 'gift'),
        giftId: _s(j['giftId']),
        icon: _s(j['icon'], '🎁'),
        name: _s(j['name']),
        text: _s(j['text']),
        claimed: _b(j['claimed']),
        at: _i(j['at']),
      );
}

class CraftItem {
  final String id, recipe, status;
  final double progress, time;
  CraftItem({
    required this.id,
    required this.recipe,
    required this.status,
    required this.progress,
    required this.time,
  });
  factory CraftItem.fromJson(Map<String, dynamic> j) => CraftItem(
        id: _s(j['id']),
        recipe: _s(j['recipe']),
        status: _s(j['status'], 'cooking'),
        progress: _d(j['progress']),
        time: _d(j['time'], 60),
      );
}

class LeaderEntry {
  final String id, name, title;
  final int level, xp, coins, farmValue;
  LeaderEntry({
    required this.id,
    required this.name,
    required this.title,
    required this.level,
    required this.xp,
    required this.coins,
    required this.farmValue,
  });
  factory LeaderEntry.fromJson(Map<String, dynamic> j) => LeaderEntry(
        id: _s(j['id']),
        name: _s(j['name']),
        title: _s(j['title']),
        level: _i(j['level']),
        xp: _i(j['xp']),
        coins: _i(j['coins']),
        farmValue: _i(j['farmValue']),
      );
}

class ChatMsg {
  final String id, name, text;
  final int at;
  ChatMsg({required this.id, required this.name, required this.text, required this.at});
  factory ChatMsg.fromJson(Map<String, dynamic> j) =>
      ChatMsg(id: _s(j['id']), name: _s(j['name']), text: _s(j['text']), at: _i(j['at']));
}

class Player {
  final String id, name;
  final int level, xp, coins, energy, maxEnergy;
  final Map<String, int> seeds;
  final Map<String, int> inventory;
  final List<TileData?> tiles;
  final List<Animal> animals;
  final List<Building> buildings;
  final Map<String, QuestProgress> quests;
  final Map<String, num> stats;
  final List<String> friends;
  final List<MailItem> mail;
  final List<CraftItem> crafts;
  final List<ChatMsg> visitLog;
  final List<Notification0> notifications;
  Player({
    required this.id,
    required this.name,
    required this.level,
    required this.xp,
    required this.coins,
    required this.energy,
    required this.maxEnergy,
    required this.seeds,
    required this.inventory,
    required this.tiles,
    required this.animals,
    required this.buildings,
    required this.quests,
    required this.stats,
    required this.friends,
    required this.mail,
    required this.crafts,
    required this.visitLog,
    required this.notifications,
  });
  factory Player.fromJson(Map<String, dynamic> j) => Player(
        id: _s(j['id']),
        name: _s(j['name']),
        level: _i(j['level'], 1),
        xp: _i(j['xp']),
        coins: _i(j['coins']),
        energy: _i(j['energy'], 30),
        maxEnergy: _i(j['maxEnergy'], 30),
        seeds: _m(j['seeds']).map((k, v) => MapEntry(k, _i(v))),
        inventory: _m(j['inventory']).map((k, v) => MapEntry(k, _i(v))),
        tiles: _l(j['tiles']).map((v) => v == null ? null : TileData.fromJson(_m(v))).toList(),
        animals: _l(j['animals']).map((v) => Animal.fromJson(_m(v))).toList(),
        buildings: _l(j['buildings']).map((v) => Building.fromJson(_m(v))).toList(),
        quests: _m(j['quests']).map((k, v) => MapEntry(k, QuestProgress.fromJson(_m(v)))),
        stats: _m(j['stats']).map((k, v) => MapEntry(k, v is num ? v : 0)),
        friends: _l(j['friends']).map((v) => _s(v)).toList(),
        mail: _l(j['mail']).map((v) => MailItem.fromJson(_m(v))).toList(),
        crafts: _l(j['crafts']).map((v) => CraftItem.fromJson(_m(v))).toList(),
        visitLog: _l(j['visitLog']).map((v) => ChatMsg.fromJson(_m(v))).toList(),
        notifications: _l(j['notifications']).map((v) => Notification0.fromJson(_m(v))).toList(),
      );
}

class QuestProgress {
  final int progress;
  final bool claimed;
  QuestProgress({required this.progress, required this.claimed});
  factory QuestProgress.fromJson(Map<String, dynamic> j) =>
      QuestProgress(progress: _i(j['progress']), claimed: _b(j['claimed']));
}

class Notification0 {
  final String id, text;
  final int at;
  Notification0({required this.id, required this.text, required this.at});
  factory Notification0.fromJson(Map<String, dynamic> j) =>
      Notification0(id: _s(j['id']), text: _s(j['text']), at: _i(j['at']));
}

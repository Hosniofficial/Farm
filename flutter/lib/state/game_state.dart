/// حالة اللعبة المركزية: الجلسة، الكتالوج، المزرعة المعروضة، الإجراءات، الصور المسبقة
import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/game_api.dart';
import '../audio/farm_sfx.dart';
import '../models/farm_models.dart';
import '../config.dart';

/// أصوات الحيوانات التي تتغير نبرتها حسب الجوع
const _moodSoundNames = {'cluck', 'quack', 'squeak', 'moo', 'baa', 'oink'};

class GameState extends ChangeNotifier {
  final GameApi api;
  final FarmSfx sfx = FarmSfx();
  Catalog? catalog;
  Player? player;
  Player? farmPlayer; // المزرعة المعروضة حالياً (أنت أو جار)
  Map<String, dynamic> meta = {};
  List<LeaderEntry> leaderboard = [];
  List<ChatMsg> chat = [];

  String tool = 'hand';
  String selectedSeed = 'wheat';
  String? pendingPlace; // 'a:chicken' أو 'b:well' بانتظار اختيار بلاطة
  String? selectedGiftTarget;

  double camX = 0, camY = 0, zoom = 1;
  int toastTick = 0;
  String toastText = '';
  bool toastError = false;

  final Map<String, ui.Image> images = {};
  StreamSubscription? _wsSub;
  Timer? _ambientTimer;
  bool loaded = false;
  String? loadError;

  GameState({required String baseUrl}) : api = GameApi(baseUrl: baseUrl) {
    _wsSub = api.messages.listen(_onWs);
  }

  Player? get viewing => farmPlayer ?? player;
  bool get visiting => viewing != null && player != null && viewing!.id != player!.id;
  Set<int> get unlockedTiles {
    final info = catalog?.levelInfo(viewing?.xp ?? 0);
    final n = info?.unlockedPlots ?? 12;
    final order = catalog?.unlockOrder ?? List.generate(64, (i) => i);
    return Set.of(order.take(n));
  }

  /// لافتات تكلفة التوسعة الأربع التالية (مطابق لتدرج الخادم)
  Map<int, int> get nextUnlockCosts {
    final info = catalog?.levelInfo(viewing?.xp ?? 0);
    final n = info?.unlockedPlots ?? 12;
    final order = catalog?.unlockOrder ?? const <int>[];
    final out = <int, int>{};
    for (int k = n; k < n + 4 && k < order.length; k++) {
      final step = k + 1 - n;
      final unit = step > 32 ? 120 : step > 20 ? 85 : 55;
      out[order[k]] = 80 + step * unit + (step > 12 ? (step - 12) * 25 : 0);
    }
    return out;
  }

  Animal? animalAt(int tile) {
    for (final a in viewing?.animals ?? const <Animal>[]) {
      if (a.tile == tile) return a;
    }
    return null;
  }

  Building? buildingAt(int tile) {
    for (final b in viewing?.buildings ?? const <Building>[]) {
      if (b.tile == tile) return b;
    }
    return null;
  }

  Future<void> bootstrap() async {
    try {
      await sfx.loadPrefs();
      await _loadImages();
      final res = await api.catalog();
      if (res['crops'] != null) catalog = Catalog.fromJson(res);
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getString('farm_token');
      if (saved != null) {
        api.token = saved;
        final p = await api.player();
        if (p['player'] != null) {
          player = Player.fromJson(p['player']);
          farmPlayer = player;
          _applyWorld(p);
          await api.connectWs();
          api.subscribe(player!.id);
        }
      }
      // صوت محيطي عشوائي كل 9 ثوانٍ (حيوان عشوائي أو طائر) كعميل الويب
      _ambientTimer = Timer.periodic(const Duration(seconds: 9), (_) => _ambientTick());
      loaded = true;
    } catch (e) {
      loadError = 'تعذر تحميل اللعبة: $e';
      loaded = true;
    }
    notifyListeners();
  }

  void _ambientTick() {
    if (player == null || catalog == null) return;
    final animals = player!.animals;
    if (animals.isNotEmpty && math.Random().nextDouble() < 0.75) {
      final a = (animals..shuffle()).first;
      final def = catalog!.animals[a.type];
      if (def != null) {
        sfx.play(def.sound, mood: a.hunger < 35 ? 'hungry' : 'happy');
        return;
      }
    }
    if (math.Random().nextDouble() < 0.5) sfx.play('bird');
  }

  /// تشغيل/إيقاف الحلقات المحيطية حسب الخلايا والطقس
  void _updateAmbient() {
    final hasHive = (viewing?.buildings ?? const <Building>[]).any((b) => b.type == 'beehive');
    final raining = (meta['weather'] ?? '') == 'rainy';
    sfx.setAmbient('bee', hasHive);
    sfx.setAmbient('rain', raining);
  }

  Future<void> _loadImages() async {
    final groups = <String, List<String>>{
      'animals': ['chicken', 'duck', 'rabbit', 'sheep', 'goat', 'cow', 'pig'],
      'buildings': [
        'coop', 'pond', 'hutch', 'sheepfold', 'goatshed', 'cowbarn', 'pigsty',
        'trough', 'lake', 'bakery', 'jamfactory', 'dairy', 'textilemill',
        'greenhouse', 'gazebo', 'flowerarch', 'lamppost', 'bench'
      ],
      'products': ['egg', 'milk', 'wool', 'honey', 'truffle'],
      'frames': [
        for (final n in ['cow', 'alpaca', 'chicken', 'duck', 'rabbit', 'sheep', 'goat', 'pig'])
          ...List.generate(8, (i) => '${n}_$i'),
        'alpaca_shorn_0', 'alpaca_shorn_1', 'alpaca_shorn_2', 'alpaca_shorn_3',
        'trough_stage_0', 'trough_stage_1', 'trough_stage_2', 'trough_stage_3'
      ],
      'images': ['farm-backdrop', 'logo-emblem'],
    };
    for (final entry in groups.entries) {
      for (final id in entry.value) {
        try {
          final data = await rootBundle.load('assets/${entry.key}/$id.png');
          final codec = await ui.instantiateImageCodec(
            data.buffer.asUint8List(),
            targetHeight: entry.key == 'products' ? 96 : 256,
          );
          final frame = await codec.getNextFrame();
          images['${entry.key}/$id'] = frame.image;
        } catch (_) {
          // صورة غير موجودة → يرسم الراسم البديل المتجهي
        }
      }
    }
  }

  ui.Image? sprite(String kind, String id) {
    const aliases = {'duck_egg': 'egg', 'goat_milk': 'milk', 'fur': 'wool'};
    return images['$kind/${aliases[id] ?? id}'];
  }

  Future<void> login(String name) async {
    final res = await api.join(name);
    if (res['player'] == null) {
      showToast(res['error'] ?? 'تعذر الدخول', true);
      return;
    }
    player = Player.fromJson(res['player']);
    farmPlayer = player;
    _applyWorld(res);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('farm_token', api.token ?? '');
    await api.connectWs();
    api.subscribe(player!.id);
    showToast('أهلاً بك في مزرعتك ${player!.name} 🌻');
    notifyListeners();
  }

  void _applyWorld(Map<String, dynamic> res) {
    if (res['meta'] != null) meta = res['meta'];
    _updateAmbient();
    if (res['leaderboard'] != null) {
      leaderboard = (res['leaderboard'] as List)
          .map((v) => LeaderEntry.fromJson(Map<String, dynamic>.from(v)))
          .toList();
    }
    if (res['chat'] != null) {
      chat = (res['chat'] as List)
          .map((v) => ChatMsg.fromJson(Map<String, dynamic>.from(v)))
          .toList();
    }
  }

  void _onWs(Map<String, dynamic> m) {
    switch (m['type']) {
      case 'farm':
        if (m['player'] != null) {
          final p = Player.fromJson(m['player']);
          if (m['ownerId'] == viewing?.id || farmPlayer == null) {
            if (player != null && p.id == player!.id) {
              player = p;
              farmPlayer = p;
            } else {
              farmPlayer = p;
            }
          }
        }
        _applyWorld(m);
        break;
      case 'farm_update':
        final ownerId = m['ownerId'];
        if (m['player'] != null) {
          final p = Player.fromJson(m['player']);
          if (ownerId == viewing?.id) {
            if (player != null && ownerId == player!.id) player = p;
            farmPlayer = p;
          }
        }
        break;
      case 'leaderboard':
        final list = m['list'];
        if (list is List) {
          leaderboard =
              list.map((v) => LeaderEntry.fromJson(Map<String, dynamic>.from(v))).toList();
        }
        break;
      case 'chat':
        final msg = m['message'];
        if (msg is Map) {
          chat.insert(0, ChatMsg.fromJson(Map<String, dynamic>.from(msg)));
          if (chat.length > 40) chat.removeLast();
        }
        break;
      case 'meta':
        if (m['meta'] != null) meta = m['meta'];
        break;
      case 'weather':
        if (m['meta'] != null) {
          final wasRainy = meta['weather'] == 'rainy';
          meta = m['meta'];
          if (!wasRainy && meta['weather'] == 'rainy') sfx.play('thunder');
          showToast(m['toast'] ?? 'تغيّر الطقس!', false);
        }
        break;
    }
    notifyListeners();
  }

  /// زيارة مزرعة لاعب آخر (تُسجَّل في سجل الزيارات)
  Future<void> visit(String id) async {
    if (id == player?.id) return goHome();
    farmPlayer = null;
    final res = await api.farm(id);
    if (res['player'] != null) {
      farmPlayer = Player.fromJson(res['player']);
      _applyWorld(res);
    }
    api.subscribe(id);
    if (player != null) api.action({'action': 'visit', 'ownerId': id});
    tool = 'hand';
    pendingPlace = null;
    notifyListeners();
  }

  Future<void> goHome() async {
    farmPlayer = player;
    tool = 'hand';
    pendingPlace = null;
    if (player != null) api.subscribe(player!.id);
    final p = await api.player();
    if (p['player'] != null) {
      player = Player.fromJson(p['player']);
      farmPlayer = player;
      _applyWorld(p);
    }
    notifyListeners();
  }

  void setCam(double dx, double dy) {
    camX += dx;
    camY += dy;
    notifyListeners();
  }

  void zoomBy(double f) {
    zoom = (zoom * f).clamp(0.7, 1.8);
    notifyListeners();
  }

  void setTool(String t) {
    tool = t;
    if (t != 'seed' && t != 'build') pendingPlace = null;
    notifyListeners();
  }

  void setSelectedSeed(String crop) {
    selectedSeed = crop;
    tool = 'seed';
    notifyListeners();
  }

  void setPendingPlace(String place) {
    pendingPlace = place;
    tool = 'build';
    notifyListeners();
  }

  /// تنفيذ إجراء وتحديث المزرعة من الخادم بعده
  Future<void> doAction(Map<String, dynamic> payload) async {
    if (player == null) return;
    final full = {'ownerId': viewing?.id ?? player!.id, ...payload};
    final res = await api.actionWs(full);
    final ok = res['ok'] == true;
    final msg = (res['message'] as String?) ?? res['error'] as String? ?? '';
    if (msg.isNotEmpty) showToast(msg, !ok);
    // صوت الإجراء بنبرة الحالة (حيوان جائع = نسخة حزينة) كعميل الويب
    final snd = res['sound'] as String?;
    if (snd != null && snd.isNotEmpty) {
      var mood = 'happy';
      final animalId = payload['animalId'];
      if (animalId != null && _moodSoundNames.contains(snd)) {
        for (final a in viewing?.animals ?? const <Animal>[]) {
          if (a.id == animalId && a.hunger < 35) mood = 'hungry';
        }
      }
      sfx.play(snd, mood: mood);
    }
    if (ok) {
      // تحديث سريع للمزرعة بعد الإجراء
      if (!visiting) {
        final p = await api.player();
        if (p['player'] != null) {
          player = Player.fromJson(p['player']);
          farmPlayer = player;
        }
      } else if (farmPlayer != null) {
        final p = await api.farm(farmPlayer!.id);
        if (p['player'] != null) farmPlayer = Player.fromJson(p['player']);
      }
    }
    notifyListeners();
  }

  Future<void> sendChat(String text) async {
    await doAction({'action': 'chat', 'text': text});
  }

  void showToast(String text, [bool error = false]) {
    toastText = text;
    toastError = error;
    toastTick++;
    notifyListeners();
  }

  static const serverInfo = serverUrl;

  @override
  void dispose() {
    _wsSub?.cancel();
    _ambientTimer?.cancel();
    sfx.dispose();
    api.dispose();
    super.dispose();
  }
}

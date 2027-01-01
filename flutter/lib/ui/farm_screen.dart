/// شاشة اللعب: الكانفاس الإيزومتري + شريط الأدوات + HUD + النوافذ
import 'package:flutter/material.dart';

import '../models/farm_models.dart';
import '../state/game_state.dart';
import 'farm_painter.dart';
import 'panels.dart';

class FarmScreen extends StatefulWidget {
  final GameState state;
  const FarmScreen({super.key, required this.state});
  @override
  State<FarmScreen> createState() => _FarmScreenState();
}

class _FarmScreenState extends State<FarmScreen> with TickerProviderStateMixin {
  int _lastToast = -1;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_onState);
    // حلقة إعادة رسم خفيفة لتحريك الحيوانات والنحل والليل
    Stream.periodic(const Duration(milliseconds: 50)).listen((_) {
      if (mounted) setState(() {});
    });
  }

  void _onState() {
    if (!mounted) return;
    if (widget.state.toastTick != _lastToast) {
      _lastToast = widget.state.toastTick;
      if (widget.state.toastText.isNotEmpty) {
        final err = widget.state.toastError;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(widget.state.toastText, textDirection: TextDirection.rtl),
          backgroundColor: err ? const Color(0xFFB23B3B) : const Color(0xFF2F7A20),
          duration: const Duration(seconds: 2),
        ));
      }
    }
    setState(() {});
  }

  @override
  void dispose() {
    widget.state.removeListener(_onState);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.state;
    final p = g.viewing;
    if (g.loadError != null) {
      return Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(body: Center(child: Text(g.loadError!, textDirection: TextDirection.rtl))),
      );
    }
    if (p == null) {
      return Directionality(textDirection: TextDirection.rtl, child: const SizedBox());
    }
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: Column(
          children: [
            _buildTopBar(g, p),
            if (g.visiting) _buildVisitBanner(g),
            Expanded(child: _buildFarm(g)),
            _buildToolbar(g),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBar(GameState g, Player p) {
    final info = g.catalog?.levelInfo(p.xp);
    final unread = p.mail.where((m) => !m.claimed).length;
    return SafeArea(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        color: const Color(0xFFF3E2C0),
        child: Row(
          children: [
            _chip('🪙 ${p.coins}'),
            const SizedBox(width: 6),
            _chip('⭐ ${p.level} — ${info?.title ?? ''}'),
            const SizedBox(width: 6),
            _chip('⚡ ${p.energy}/${p.maxEnergy}'),
            const Spacer(),
            _iconBtn('🛒', 'المتجر', () => showShopPanel(context, g)),
            _iconBtn('🧺', 'المخزن', () => showWarehousePanel(context, g)),
            _iconBtn('🍳', 'المطبخ', () => showKitchenPanel(context, g)),
            _iconBtn('🏆', 'الترتيب', () => showLeaderboardPanel(context, g)),
            Stack(children: [
              _iconBtn('📬', 'البريد', () => showMailPanel(context, g)),
              if (unread > 0)
                Positioned(
                  left: 2, top: 2,
                  child: CircleAvatar(radius: 8, backgroundColor: Colors.red, child: Text('$unread', style: const TextStyle(fontSize: 9, color: Colors.white))),
                ),
            ]),
            _iconBtn('💚', 'الأصدقاء', () => showFriendsPanel(context, g)),
            _iconBtn('📜', 'المهام', () => showQuestsPanel(context, g)),
            _iconBtn('📊', 'إحصائياتي', () => showStatsPanel(context, g)),
            _iconBtn('💬', 'الدردشة', () => showChatPanel(context, g)),
            _iconBtn(g.sfx.enabled ? '🔊' : '🔇', 'الصوت', () async {
              await g.sfx.toggle();
              setState(() {});
            }),
          ],
        ),
      ),
    );
  }

  Widget _chip(String text) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: const Color(0xFF6D4520),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Text(text, style: const TextStyle(color: Colors.white, fontSize: 12)),
      );

  Widget _iconBtn(String emoji, String tooltip, VoidCallback onTap) => Tooltip(
        message: tooltip,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 4),
            child: Text(emoji, style: const TextStyle(fontSize: 20)),
          ),
        ),
      );

  Widget _buildVisitBanner(GameState g) => Container(
        color: const Color(0xFF2F7A20),
        padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 12),
        child: Row(
          children: [
            Text('👁️ تُشاهد الآن مزرعة «${g.viewing?.name ?? ''}» — التخزين والبناء معطلان',
                style: const TextStyle(color: Colors.white, fontSize: 12)),
            const Spacer(),
            TextButton(
              onPressed: g.goHome,
              child: const Text('العودة لمزرعتي 🏠', style: TextStyle(color: Color(0xFFF3E2C0))),
            ),
          ],
        ),
      );

  Widget _buildFarm(GameState g) {
    return LayoutBuilder(builder: (context, box) {
      final size = box.biggest;
      return GestureDetector(
        behavior: HitTestBehavior.opaque,
        onPanUpdate: (d) => g.setCam(d.delta.dx, d.delta.dy),
        onPanEnd: (_) {},
        onTapUp: (d) => _onTap(g, screenToTile(size, g, d.localPosition), d.localPosition),
        onDoubleTapDown: (d) {
          final t = screenToTile(size, g, d.localPosition);
          if (t >= 0) _showTileInfo(g, t);
        },
        child: Stack(
          children: [
            Positioned.fill(
              child: Container(
                color: const Color(0xFF9EDC77),
                child: CustomPaint(
                  painter: FarmPainter(g, DateTime.now().millisecondsSinceEpoch / 1000.0),
                  size: Size.infinite,
                ),
              ),
            ),
            // أزرار التكبير
            Positioned(
              bottom: 12, left: 12,
              child: Column(children: [
                FloatingActionButton.small(heroTag: 'z+', onPressed: () => g.zoomBy(1.2), child: const Text('➕')),
                const SizedBox(height: 6),
                FloatingActionButton.small(heroTag: 'z-', onPressed: () => g.zoomBy(1 / 1.2), child: const Text('➖')),
              ]),
            ),
          ],
        ),
      );
    });
  }

  Future<void> _onTap(GameState g, int tile, Offset pos) async {
    if (tile < 0 || g.viewing == null) return;
    final v = g.viewing!;
    final locked = !g.unlockedTiles.contains(tile);

    // وضع البناء/الحيوان: شراء ووضع على بلاطة فارغة
    if (g.pendingPlace != null && !locked) {
      final kind = g.pendingPlace![0] == 'a' ? 'animal' : 'building';
      final id = g.pendingPlace!.split(':')[1];
      final occupied = v.tiles.length > tile && v.tiles[tile] != null;
      if (occupied) return g.showToast('اختر قطعة أرض فارغة', true);
      final res = await g.doAction({'action': 'buy', 'kind': kind, 'id': id, 'tile': tile});
      if (res['ok'] == true || res['message'] != null && (res['message'] as String).isNotEmpty) {
        g.pendingPlace = null;
        g.tool = 'hand';
      }
      return;
    }
    if (locked) {
      final cost = g.nextUnlockCosts[tile];
      if (cost != null) {
        return _confirmUnlock(g, tile, cost);
      }
      return g.showToast('هذه القطعة مقفلة — وسّع تدريجياً نحو الخارج 🔒', true);
    }

    final t = v.tiles.length > tile ? v.tiles[tile] : null;
    final animal = g.animalAt(tile);
    final building = g.buildingAt(tile);

    switch (g.tool) {
      case 'hoe':
        await g.doAction({'action': 'till', 'tile': tile});
        break;
      case 'seed':
        await g.doAction({'action': 'plant', 'tile': tile, 'crop': g.selectedSeed});
        break;
      case 'water':
        await g.doAction({'action': 'water', 'tile': tile});
        break;
      case 'fertilizer':
        if (t == null) return g.showToast('حرث الأرض أولاً ثم سمّدها', true);
        await g.doAction({'action': 'fertilize', 'tile': tile});
        break;
      case 'pesticide':
        if (t == null) return g.showToast('لا حاجة للدواء هنا', true);
        await g.doAction({'action': 'cure', 'tile': tile});
        break;
      case 'clear':
        if (t == null) return g.showToast('لا يوجد ما يُنظّف هنا', true);
        await g.doAction({'action': 'clear', 'tile': tile});
        break;
      case 'feed':
        if (animal == null) return g.showToast('اختر حيواناً لإطعامه', true);
        await g.doAction({'action': 'feed', 'animalId': animal.id});
        break;
      case 'hand':
      default:
        // الجمع الذكي: حصاد / جمع منتج / فتح بلاطة
        if (t?.kind == 'crop') {
          await g.doAction({'action': 'harvest', 'tile': tile});
        } else if (animal != null && animal.productReady) {
          await g.doAction({'action': 'collect', 'animalId': animal.id});
        } else if (building != null && building.productReady) {
          await g.doAction({'action': 'collect', 'buildingId': building.id});
        } else if (animal != null) {
          await g.doAction({'action': 'feed', 'animalId': animal.id});
        } else if (t?.kind == 'soil' || t == null) {
          await _showTileMenu(g, tile, t, animal, building);
        }
        break;
    }
  }

  Future<void> _confirmUnlock(GameState g, int tile, int cost) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(
      title: const Text('فتح قطعة أرض جديدة'),
      content: Text('تكلفة هذه التوسعة $cost 🪙. هل تريد المتابعة؟'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('لاحقاً')),
        FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('افتح!')),
      ],
    ));
    if (ok == true) await g.doAction({'action': 'unlockPlot', 'tile': tile});
  }

  void _showTileInfo(GameState g, int tile) {
    final t = g.viewing?.tiles.length == tile + 1 ? g.viewing!.tiles[tile] : (tile < 64 ? g.viewing!.tiles[tile] : null);
    g.showToast(t == null ? 'أرض عشبية فارغة 🌱' : 'بلاطة: ${t.kind}');
  }

  Future<void> _showTileMenu(GameState g, int tile, TileData? t, Animal? a, Building? b) async {
    await showModalBottomSheet(context: context, builder: (ctx) => Directionality(
      textDirection: TextDirection.rtl,
      child: SafeArea(child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('بلاطة رقم $tile', style: const TextStyle(fontWeight: FontWeight.bold)),
          const SizedBox(height: 10),
          if (t?.kind == 'soil') ...[
            OutlinedButton.icon(onPressed: () { Navigator.pop(ctx); g.doAction({'action': 'plant', 'tile': tile, 'crop': g.selectedSeed}); }, icon: const Text('🌱'), label: Text('ازرع ${g.catalog?.crops[g.selectedSeed]?.name ?? ''}')),
          ],
          if (a != null) OutlinedButton.icon(onPressed: () { Navigator.pop(ctx); g.doAction({'action': 'feed', 'animalId': a.id}); }, icon: const Text('🌾'), label: const Text('أطعِم الحيوان')),
          if (b != null) OutlinedButton.icon(onPressed: () { Navigator.pop(ctx); g.doAction({'action': 'collect', 'buildingId': b.id}); }, icon: const Text('🧺'), label: const Text('اجمع من المبنى')),
          OutlinedButton.icon(onPressed: () { Navigator.pop(ctx); g.doAction({'action': 'water', 'tile': tile}); }, icon: const Text('💧'), label: const Text('اسقِ')),
        ]),
      )),
    ));
  }

  Widget _buildToolbar(GameState g) {
    final tools = [
      ['hand', '🧺', 'جمع/سرقة'],
      ['hoe', '⛏️', 'حرث'],
      ['seed', '🌱', 'بذر'],
      ['water', '💧', 'سقي'],
      ['fertilizer', '✨', 'تسميد'],
      ['pesticide', '🧪', 'دواء'],
      ['clear', '🧹', 'تنظيف'],
      ['feed', '🌾', 'إطعام'],
    ];
    final crops = g.catalog?.crops.values.where((c) => c.level <= (g.player?.level ?? 1)).toList() ?? const <CropDef>[];
    return Container(
      color: const Color(0xFF6D4520),
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 8),
      child: SafeArea(
        top: false,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (g.tool == 'seed')
            SizedBox(
              height: 40,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: crops.length,
                separatorBuilder: (_, __) => const SizedBox(width: 6),
                itemBuilder: (ctx, i) {
                  final c = crops[i];
                  final sel = g.selectedSeed == c.id;
                  return ChoiceChip(
                    label: Text('${c.icon} ${c.name}'),
                    selected: sel,
                    onSelected: (_) => g.setSelectedSeed(c.id),
                    labelStyle: TextStyle(color: sel ? Colors.white : const Color(0xFF6D4520), fontSize: 12),
                    selectedColor: const Color(0xFF2F7A20),
                  );
                },
              ),
            ),
          if (g.pendingPlace != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text('اختر بلاطة فارغة لوضع: ${g.pendingPlace}', style: const TextStyle(color: Colors.white, fontSize: 12)),
            ),
          Row(
            children: [
              for (final t in tools)
                Expanded(child: _toolBtn(g, t[0], t[1], t[2])),
            ],
          ),
        ]),
      ),
    );
  }

  Widget _toolBtn(GameState g, String id, String emoji, String label) {
    final active = g.tool == id || (id == 'build' && g.pendingPlace != null);
    return InkWell(
      onTap: () => g.setTool(id),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 2),
        padding: const EdgeInsets.symmetric(vertical: 4),
        decoration: BoxDecoration(
          color: active ? const Color(0xFFF3C13A) : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(emoji, style: const TextStyle(fontSize: 18)),
          Text(label, style: TextStyle(fontSize: 9, color: active ? Colors.black : Colors.white70)),
        ]),
      ),
    );
  }
}

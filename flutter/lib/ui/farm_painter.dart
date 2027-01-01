/// الراسم الإيزومتري للجزيرة: البلاطات، المحاصيل، الحيوانات (صور)، المباني، التوسعات
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../models/farm_models.dart';
import '../state/game_state.dart';

const int gridSize = 8;
const double tw = 88, th = 44;

class FarmPainter extends CustomPainter {
  final GameState state;
  final double timeSec;
  FarmPainter(this.state, this.timeSec);

  @override
  void paint(Canvas canvas, Size size) {
    final viewing = state.viewing;
    if (viewing == null) return;
    final zoom = state.zoom;
    final originX = size.width / 2 + state.camX * zoom;
    final originY = size.height * 0.30 + state.camY * zoom;

    final scale = math.max(0.45, math.min(1.3,
        math.min(size.width / (gridSize * tw * 1.35), size.height / (gridSize * th * 2.1))));
    final s = scale * zoom;

    final unlocked = state.unlockedTiles;
    final nextCosts = state.nextUnlockCosts;
    final animalById = {for (final a in viewing.animals) a.id: a};
    final buildingById = {for (final b in viewing.buildings) b.id: b};

    canvas.save();
    canvas.translate(originX, originY);
    canvas.scale(s, s);

    _drawIsland(canvas, s);
    _drawRimDecor(canvas, unlocked.length, timeSec);

    // رسم البلاطات بترتيب العمق (صف + عمود)
    final order = List.generate(gridSize * gridSize, (i) => i)
      ..sort((a, b) => (a ~/ gridSize + a % gridSize) - (b ~/ gridSize + b % gridSize));
    for (final idx in order) {
      final col = idx % gridSize, row = idx ~/ gridSize;
      final lx = (col - row) * tw / 2, ly = (col + row) * th / 2;
      canvas.save();
      canvas.translate(lx, ly);
      final tile = viewing.tiles.length > idx ? viewing.tiles[idx] : null;
      final isUnlocked = unlocked.contains(idx);
      _drawTileBase(canvas, tile, isUnlocked, idx, timeSec);
      if (!isUnlocked) {
        _drawWild(canvas, idx, timeSec);
        final cost = nextCosts[idx];
        if (cost != null) {
          _drawExpandSign(canvas, cost, timeSec);
        } else {
          _drawLock(canvas);
        }
      } else if (tile != null) {
        switch (tile.kind) {
          case 'crop':
            final def = state.catalog?.crops[tile.crop];
            if (def != null) _drawCrop(canvas, tile, def, idx, timeSec);
            break;
          case 'animal':
            final a = animalById[tile.animalId];
            final def = a != null ? state.catalog?.animals[a.type] : null;
            if (a != null && def != null) _drawAnimal(canvas, a, def, idx, timeSec);
            break;
          case 'building':
            final b = buildingById[tile.buildingId];
            final def = b != null ? state.catalog?.buildings[b.type] : null;
            if (b != null && def != null) _drawBuilding(canvas, b, def, timeSec);
            break;
        }
      }
      canvas.restore();
    }
    canvas.restore();

    _drawNight(canvas, size);
  }

  void _drawIsland(Canvas c, double s) {
    final hw = gridSize * tw / 2;
    final midY = (gridSize - 1) * th / 2;
    final topY = -th / 2 - 12, botY = (gridSize - 1) * th + th / 2 + 12;
    final path = Path()
      ..moveTo(0, topY)
      ..quadraticBezierTo(hw * 0.78, midY * 0.42, hw + 18, midY)
      ..quadraticBezierTo(hw * 0.78, midY + (botY - midY) * 0.58, 0, botY)
      ..quadraticBezierTo(-hw * 0.78, midY + (botY - midY) * 0.58, -hw - 18, midY)
      ..quadraticBezierTo(-hw * 0.78, midY * 0.42, 0, topY)
      ..close();
    c.drawPath(path, Paint()..color = const Color(0xFF6DB94E));
    c.drawPath(path, Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..color = const Color(0xFFA9E47C));
    // الجانب الترابي
    final side = Path()
      ..moveTo(-hw - 16, midY + 2)
      ..quadraticBezierTo(-hw * 0.78, midY + (botY - midY) * 0.58 + 2, 0, botY + 2)
      ..quadraticBezierTo(hw * 0.78, midY + (botY - midY) * 0.58 + 2, hw + 16, midY + 2)
      ..lineTo(hw + 12, midY + 20)
      ..quadraticBezierTo(hw * 0.78, midY + (botY - midY) * 0.58 + 20, 0, botY + 20)
      ..quadraticBezierTo(-hw * 0.78, midY + (botY - midY) * 0.58 + 20, -hw - 12, midY + 20)
      ..close();
    c.drawPath(side, Paint()..color = const Color(0xFF8A582E));
  }

  // زينة الحواف تتقدم مع عدد القطع المفتوحة (5 مراحل كعميل الويب)
  void _drawRimDecor(Canvas c, int unlockedCount, double t) {
    final tier = unlockedCount >= 44 ? 4 : unlockedCount >= 32 ? 3 : unlockedCount >= 20 ? 2 : unlockedCount >= 12 ? 1 : 0;
    final hw = gridSize * tw / 2;
    final midY = (gridSize - 1) * th / 2;
    final botY = (gridSize - 1) * th + th / 2 + 12;
    Offset rim(double a) {
      final x = math.cos(a) * (hw + 18) * 0.99;
      final y = midY + math.sin(a) * ((botY - midY) * 1.35) * 0.99;
      return Offset(x, y.clamp(-th / 2 - 2.0, botY - 6.0));
    }
    _rimTree(c, rim(math.pi * 0.62), t, 1);
    _rimTree(c, rim(math.pi * 0.38), t, 0.85);
    _rimTree(c, rim(math.pi * 1.38), t, 1);
    if (tier >= 1) {
      _rimBush(c, rim(math.pi * 0.85));
      _rimBush(c, rim(math.pi * 1.15));
    }
    if (tier >= 2) _rimFlowers(c, rim(math.pi), t);
    if (tier >= 3) {
      for (int i = -3; i <= 3; i++) {
        _rimStone(c, rim(math.pi / 2 + i * 0.16));
      }
    }
    if (tier >= 4) _watchtower(c, rim(-math.pi / 2), t);
  }

  void _rimTree(Canvas c, Offset o, double t, double s) {
    c.save(); c.translate(o.dx, o.dy); c.scale(s, s);
    c.drawRect(Rect.fromCenter(center: const Offset(0, -7), width: 6, height: 16), Paint()..color = const Color(0xFF7A4A24));
    final sway = math.sin(t * 1.2 + o.dx * 0.05) * 2;
    for (final p in [const Offset(0, -22), const Offset(-8, -16), const Offset(8, -17), Offset(sway, -30)]) {
      final r = p.dy < -25 ? 9.0 : 11.0;
      c.drawCircle(p, r, Paint()..color = p.dy < -25 ? const Color(0xFF63BB4E) : const Color(0xFF4E9E3C));
    }
    c.restore();
  }

  void _rimBush(Canvas c, Offset o) {
    c.save(); c.translate(o.dx, o.dy);
    c.drawCircle(const Offset(-4, -5), 7, Paint()..color = const Color(0xFF57A844));
    c.drawCircle(const Offset(4, -4), 6, Paint()..color = const Color(0xFF4A9A3A));
    c.drawCircle(const Offset(0, -8), 6.5, Paint()..color = const Color(0xFF63BB4E));
    c.restore();
  }

  void _rimFlowers(Canvas c, Offset o, double t) {
    c.save(); c.translate(o.dx, o.dy);
    final cols = [const Color(0xFFFF6B8B), const Color(0xFFFFD54A), const Color(0xFFFF8FB1)];
    for (int i = 0; i < 3; i++) {
      final fx = (i - 1) * 7 + math.sin(t * 1.5 + i) * 1.2;
      c.drawCircle(Offset(fx, -7), 3, Paint()..color = cols[i]);
      c.drawCircle(Offset(fx, -7), 1.1, Paint()..color = Colors.white);
    }
    c.restore();
  }

  void _rimStone(Canvas c, Offset o) {
    c.save(); c.translate(o.dx, o.dy);
    c.drawOval(Rect.fromCenter(center: Offset.zero, width: 18, height: 11), Paint()..color = const Color(0xFFA8A79E));
    c.drawOval(Rect.fromCenter(center: const Offset(-2, -2), width: 9, height: 5), Paint()..color = const Color(0xFFC2C1B8));
    c.restore();
  }

  void _watchtower(Canvas c, Offset o, double t) {
    c.save(); c.translate(o.dx, o.dy);
    c.drawRect(Rect.fromLTWH(-8, -26, 16, 26), Paint()..color = const Color(0xFF8B5A2B));
    final roof = Path()
      ..moveTo(-10, -26)..lineTo(0, -36)..lineTo(10, -26)..close();
    c.drawPath(roof, Paint()..color = const Color(0xFFC84835));
    final fw = math.sin(t * 3) * 2;
    final flag = Path()
      ..moveTo(0, -36)..lineTo(11 + fw, -33)..lineTo(0, -30)..close();
    c.drawPath(flag, Paint()..color = const Color(0xFFE8C547));
    c.restore();
  }

  void _drawTileBase(Canvas c, TileData? tile, bool unlocked, int idx, double t) {
    final hw = tw / 2, hh = th / 2;
    final diamond = Path()
      ..moveTo(0, -hh)..lineTo(hw, 0)..lineTo(0, hh)..lineTo(-hw, 0)..close();
    if (!unlocked) {
      c.drawPath(diamond, Paint()..color = const Color(0xFF7CC35A));
      c.drawPath(diamond, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2
        ..color = const Color(0xFF4A8C34));
      return;
    }
    final isSoil = tile != null;
    if (isSoil) {
      c.drawPath(diamond, Paint()..color = const Color(0xFF8D552C));
      c.save();
      c.clipPath(diamond);
      for (int i = -2; i <= 2; i++) {
        c.drawLine(Offset(i * 16.0, -hh + 4), Offset(i * 16.0 + 8, hh - 4), Paint()
          ..color = const Color(0xFF754420)
          ..strokeWidth = 2);
      }
      c.restore();
      c.drawPath(diamond, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5
        ..color = const Color(0xFF5E3617));
    } else {
      c.drawPath(diamond, Paint()..color = const Color(0xFF85CC5C));
      c.drawPath(diamond, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = const Color(0xFF63A948));
    }
  }

  // بريّة حتمية على القطع المقفلة: شجرة/شجيرة/صخرة/زهور
  void _drawWild(Canvas c, int idx, double t) {
    final r = (idx * 2654435761 % 1000) / 1000;
    if (r > 0.82) {
      c.drawRect(Rect.fromCenter(center: const Offset(0, -7), width: 5, height: 13), Paint()..color = const Color(0xFF7A4A24));
      c.drawCircle(const Offset(0, -18), 9, Paint()..color = const Color(0xFF4E9E3C));
      c.drawCircle(Offset(math.sin(t + idx) * 1.5, -24), 6, Paint()..color = const Color(0xFF63BB4E));
    } else if (r > 0.58) {
      c.drawOval(Rect.fromCenter(center: const Offset(0, -3), width: 15, height: 10), Paint()..color = const Color(0xFFA8A79E));
    } else if (r > 0.45) {
      for (int i = 0; i < 3; i++) {
        c.drawCircle(Offset((i - 1) * 7.0, -4), 2.6, Paint()..color = [const Color(0xFFFF6B8B), const Color(0xFFFFD54A), const Color(0xFFB97CFF)][i]);
      }
    }
  }

  void _drawExpandSign(Canvas c, int cost, double t) {
    c.save();
    c.translate(0, -14);
    c.drawRect(Rect.fromLTWH(-1.6, -2, 3.2, 16), Paint()..color = const Color(0xFF8B5A2B));
    final board = Path()
      ..moveTo(-20, -14)..lineTo(20, -14)..lineTo(14, -2)..lineTo(-14, -2)..close();
    c.drawPath(board, Paint()..color = const Color(0xFFE8D5A5));
    c.drawPath(board, Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4
      ..color = const Color(0xFF6D4520));
    _text(c, const Offset(-20, -12), '$cost 🪙', 9.5, bold: true);
    c.restore();
  }

  void _drawLock(Canvas c) {
    _text(c, const Offset(-8, -8), '🔒', 15);
  }

  void _drawCrop(Canvas c, TileData tile, CropDef def, int idx, double t) {
    final ratio = (tile.progress / def.growTime).clamp(0.0, 1.0);
    final stage = tile.withered ? 4 : math.min(def.stages - 1, (ratio * def.stages).floor());
    final growth = 0.25 + ratio * 0.75;
    final color = tile.withered ? const Color(0xFF8C7A45) : hexColor(def.color);
    // انسياب رياح مطابق للويب: دوران حول القاعدة بطور مختلف لكل بلاطة
    final sway = math.sin(t * 2.2 + idx * 1.3) * 0.055;
    c.save();
    c.translate(0, 4);
    c.rotate(sway);
    final stem = Paint()
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round
      ..color = tile.withered ? const Color(0xFF8C7A45) : const Color(0xFF4EA938);
    final h = 10 + growth * 18;
    if (stage > 0) c.drawLine(Offset(0, 0), Offset(0, -h), stem);
    if (stage >= 2) {
      c.drawCircle(Offset(0, -h), 4.5 * growth, Paint()..color = def.accent.isEmpty ? color : hexColor(def.accent));
    }
    if (stage >= 3 && !tile.withered) {
      c.drawCircle(Offset(0, -h), 6.5, Paint()..color = color);
      if (ratio >= 1) {
        // لمعان النضج
        final a = t * 1.8 + idx * 0.7;
        c.drawCircle(Offset(math.cos(a) * 13, -h - 6 + math.sin(a) * 5), 2.5, Paint()..color = const Color(0xFFFFF176));
      }
    }
    c.restore();
  }

  // اختيار إطار الأنيمشن حسب الحالة (نظام مطابق للويب)
  String? _animFrame(String type, String state, double t, double seed) {
    if (!['cow', 'alpaca', 'chicken', 'duck', 'rabbit', 'sheep', 'goat', 'pig'].contains(type)) {
      return null;
    }
    List<int> frames;
    double fps;
    switch (state) {
      case 'eating':
        frames = const [6, 7]; fps = 3;
        break;
      case 'happy':
      case 'collected':
        frames = const [5]; fps = 1;
        break;
      default:
        frames = const [0, 1, 2, 3]; fps = type == 'chicken' ? 7 : 5.5;
    }
    final i = (t * fps + seed).floor() % frames.length;
    return '${type}_${frames[i]}';
  }

  void _drawAnimal(Canvas c, Animal a, AnimalDef def, int idx, double t) {
    final t2 = t * 1000;
    final hungry = a.state == 'hungry' || a.hunger < 35;
    final eating = a.state == 'eating';
    final happy = a.state == 'happy';
    final speed = hungry ? 0.45 : eating ? 0.08 : happy ? 1.5 : 0.85;
    final roamX = eating ? 0 : math.sin(t * speed + idx * 1.7) * 12;
    final bob = eating ? 0.0 : (math.sin(t * 4 * speed + idx) * (hungry ? 0.8 : 2.5)).abs();
    final facing = math.cos(t * speed + idx * 1.7) > 0 ? 1.0 : -1.0;

    // الظل
    c.drawOval(Rect.fromCenter(center: const Offset(0, 5), width: 30, height: 11), Paint()..color = const Color(0x3819370F));
    final img = state.sprite('animals', a.type);
    final frameId = _animFrame(a.type, a.state, t, idx * 0.7);
    final frame = frameId != null ? state.sprite('frames', frameId) : null;
    final chosen = frame ?? img;
    if (chosen != null) {
      c.save();
      c.translate(roamX, -bob);
      c.scale(facing, 1);
      const targetH = 54.0;
      final w = chosen.width * (targetH / chosen.height);
      c.drawImageRect(chosen, Rect.fromLTWH(0, 0, chosen.width.toDouble(), chosen.height.toDouble()),
          Rect.fromCenter(center: const Offset(0, -18), width: w, height: targetH), Paint());
      c.restore();
    } else {
      // بديل متجهي بسيط: جسم بيضاوي بلون الحيوان
      c.save(); c.translate(roamX, -bob);
      c.drawOval(Rect.fromCenter(center: const Offset(0, -12), width: 26, height: 20), Paint()..color = const Color(0xFFEAD9B8));
      c.drawOval(Rect.fromCenter(center: Offset(11 * facing, -18), width: 14, height: 13), Paint()..color = const Color(0xFFF2E2C4));
      c.restore();
    }
    // مؤشرات الحالة
    final markY = -52.0 + bob;
    if (a.productReady) {
      c.drawCircle(Offset(0, markY), 10, Paint()..color = const Color(0xFFFFF8DC));
      c.drawCircle(Offset(0, markY), 10, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..color = const Color(0xFFE0A72C));
      final pImg = state.sprite('products', def.product);
      if (pImg != null) {
        const ph = 15.0;
        final pw = pImg.width * (ph / pImg.height);
        c.drawImageRect(pImg, Rect.fromLTWH(0, 0, pImg.width.toDouble(), pImg.height.toDouble()),
            Rect.fromCenter(center: Offset(0, markY), width: pw, height: ph), Paint());
      } else {
        _text(c, Offset(-9, markY - 9), def.productIcon, 13);
      }
    } else if (hungry) {
      _text(c, Offset(-9, markY - 9 + math.sin(t * 3) * 2), '🍽️', 13);
    } else if (happy) {
      _text(c, Offset(-6, markY - 9), '❤️', 11);
    }
    if (a.hunger < 65) {
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(-13, -34, 26, 4), const Radius.circular(2)), Paint()..color = const Color(0xFF4A2D15));
      final w = math.max(1.0, 24 * a.hunger / 100);
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(-12, -33, w, 2), const Radius.circular(1)),
          Paint()..color = a.hunger < 35 ? const Color(0xFFE5483D) : const Color(0xFFF3C13A));
    }
    if (eating) {
      for (int i = 0; i < 3; i++) {
        final ang = t * 5 + i * 2.0;
        c.drawCircle(Offset(16 + math.cos(ang) * 5, -2 - math.sin(ang).abs() * 7), 1.4, Paint()..color = const Color(0xFFE5C66A));
      }
    }
  }

  void _drawBuilding(Canvas c, Building b, BuildingDef def, double t) {
    final img = state.sprite('buildings', b.type);
    double hh;
    if (img != null) {
      const targetH = 76.0;
      final w = img.width * (targetH / img.height);
      hh = targetH;
      c.drawImageRect(img, Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble()),
          Rect.fromCenter(center: const Offset(0, -33), width: w, height: targetH), Paint());
    } else {
      // هيكل عام متجهي
      c.drawRect(Rect.fromLTWH(-16, -18, 32, 21), Paint()..color = const Color(0xFFD9A15E));
      final roof = Path()
        ..moveTo(-19, -18)..lineTo(0, -34)..lineTo(19, -18)..close();
      c.drawPath(roof, Paint()..color = const Color(0xFFC84835));
      hh = 34;
    }
    if (b.productReady) {
      final y = -hh - 12;
      c.drawCircle(Offset(13, y), 9, Paint()..color = const Color(0xFFFFF8DC));
      c.drawCircle(Offset(13, y), 9, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..color = const Color(0xFFE0A72C));
      final pImg = def.product != null ? state.sprite('products', def.product!) : null;
      if (pImg != null) {
        const ph = 13.0;
        final pw = pImg.width * (ph / pImg.height);
        c.drawImageRect(pImg, Rect.fromLTWH(0, 0, pImg.width.toDouble(), pImg.height.toDouble()),
            Rect.fromCenter(center: Offset(13, y), width: pw, height: ph), Paint());
      } else {
        _text(c, Offset(13 - 8, y - 9), def.productIcon ?? '🎁', 12);
      }
    }
  }

  void _drawNight(Canvas c, Size size) {
    final hour = (state.meta['hour'] as num?)?.toDouble() ?? 12;
    double night = 0;
    if (hour < 6) {
      night = 0.36;
    } else if (hour < 8) {
      night = 0.36 * (8 - hour) / 2;
    } else if (hour > 18) {
      night = 0.36 * math.min(1, (hour - 18) / 3);
    }
    if (night > 0.01) {
      c.drawRect(Offset.zero & size, Paint()..color = const Color(0x5C121C52));
    }
  }

  void _text(Canvas c, Offset topLeft, String s, double size, {bool bold = false}) {
    final tp = TextPainter(
      text: TextSpan(text: s, style: TextStyle(fontSize: size, fontWeight: bold ? FontWeight.bold : FontWeight.normal)),
      textDirection: TextDirection.rtl,
    )..layout();
    tp.paint(c, topLeft);
  }

  @override
  bool shouldRepaint(covariant FarmPainter old) => true;
}

/// تحويل نقطة الشاشة إلى رقم البلاطة (نفس معادلة الويب)
int screenToTile(Size size, GameState state, Offset pos) {
  final zoom = state.zoom;
  final s = math.max(0.45, math.min(1.3,
      math.min(size.width / (gridSize * tw * 1.35), size.height / (gridSize * th * 2.1)))) * zoom;
  final originX = size.width / 2 + state.camX * zoom;
  final originY = size.height * 0.30 + state.camY * zoom;
  final lx = (pos.dx - originX) / s;
  final ly = (pos.dy - originY) / s;
  final col = ((lx / (tw / 2) + ly / (th / 2)) / 2 + 0.5).floor();
  final row = ((ly / (th / 2) - lx / (tw / 2)) / 2 + 0.5).floor();
  if (col < 0 || row < 0 || col >= gridSize || row >= gridSize) return -1;
  final cx = (col - row) * tw / 2, cy = (col + row) * th / 2;
  if ((lx - cx).abs() / (tw / 2) + (ly - cy).abs() / (th / 2) > 1.02) return -1;
  return row * gridSize + col;
}

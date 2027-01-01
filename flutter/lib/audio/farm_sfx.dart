/// محرك صوت الهاتف — نفس مؤثرات الويب مُصدَّرة كملفات WAV (بُنيت بمعادلات audio.js)
/// المؤثرات القصيرة عبر AudioPool (لا تأخير)، والمحيطية (أزيز/مطر) بحلقة مستمرة
import 'package:audioplayers/audioplayers.dart';
import 'package:shared_preferences/shared_preferences.dart';

class FarmSfx {
  final Map<String, Future<AudioPool>> _pools = {};
  AudioPlayer? _bee;
  AudioPlayer? _rain;
  bool enabled = true;

  /// أصوات الحيوانات لها نسختا الحالة (سعيد/جائع)
  static const _moodNames = {'cluck', 'quack', 'squeak', 'moo', 'baa', 'oink'};

  Future<void> loadPrefs() async {
    try {
      final p = await SharedPreferences.getInstance();
      enabled = p.getString('farm_sound') != '0';
    } catch (_) {}
  }

  Future<bool> toggle() async {
    enabled = !enabled;
    try {
      final p = await SharedPreferences.getInstance();
      await p.setString('farm_sound', enabled ? '1' : '0');
    } catch (_) {}
    if (!enabled) {
      await setAmbient('bee', false);
      await setAmbient('rain', false);
    }
    return enabled;
  }

  String _file(String name, String mood) {
    if (_moodNames.contains(name)) {
      return 'sfx/${name}_${mood == 'hungry' ? 'hungry' : 'happy'}.wav';
    }
    return 'sfx/$name.wav';
  }

  /// تشغيل مؤثر (اسمه كما يرسله الخادم في result.sound)
  Future<void> play(String name, {String mood = 'happy'}) async {
    if (!enabled || name.isEmpty) return;
    try {
      final f = _file(name, mood);
      final pool = _pools.putIfAbsent(
        f,
        () => AudioPool.create(source: AssetSource(f), maxPlayers: 4),
      );
      final p = await pool;
      await p.start();
    } catch (_) {}
  }

  /// الحلقات المحيطية: أزيز النحل عند وجود خلايا، المطر أثناء المطر
  Future<void> setAmbient(String kind, bool active) async {
    if (!enabled) active = false;
    try {
      if (kind == 'bee') {
        if (active && _bee == null) {
          _bee = AudioPlayer();
          await _bee!.setReleaseMode(ReleaseMode.loop);
          await _bee!.setVolume(0.7);
          await _bee!.play(AssetSource('sfx/bee_loop.wav'));
        } else if (!active && _bee != null) {
          await _bee!.stop();
          await _bee!.dispose();
          _bee = null;
        }
      } else if (kind == 'rain') {
        if (active && _rain == null) {
          _rain = AudioPlayer();
          await _rain!.setReleaseMode(ReleaseMode.loop);
          await _rain!.setVolume(0.8);
          await _rain!.play(AssetSource('sfx/rain_loop.wav'));
        } else if (!active && _rain != null) {
          await _rain!.stop();
          await _rain!.dispose();
          _rain = null;
        }
      }
    } catch (_) {}
  }

  /// إيقاف كل شيء (عند الخروج)
  Future<void> dispose() async {
    try {
      await setAmbient('bee', false);
      await setAmbient('rain', false);
      for (final f in _pools.values) {
        final p = await f;
        await p.dispose();
      }
      _pools.clear();
    } catch (_) {}
  }
}

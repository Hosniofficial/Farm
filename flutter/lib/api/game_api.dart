/// عميل الشبكة: REST + WebSocket بنفس بروتوكول عميل الويب (api.js)
import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:web_socket_channel/web_socket_channel.dart';

class GameApi {
  final String baseUrl;
  String? token;
  WebSocketChannel? _ws;
  StreamController<Map<String, dynamic>> _wsIn =
      StreamController<Map<String, dynamic>>.broadcast();
  Timer? _reconnect;
  int _requestId = 0;
  bool _disposed = false;
  bool _connecting = false;

  /// رسائل الخادم عبر WebSocket (farm_update / leaderboard / chat / meta ...)
  Stream<Map<String, dynamic>> get messages => _wsIn.stream;
  bool get wsOpen => _ws != null && _ws!.closeCode == null;

  GameApi({required this.baseUrl});

  Uri _uri(String path, [Map<String, String>? q]) =>
      Uri.parse('$baseUrl$path').replace(queryParameters: q);

  Map<String, dynamic> _decode(http.Response r) {
    final body = utf8.decode(r.bodyBytes);
    try {
      return jsonDecode(body) as Map<String, dynamic>;
    } catch (_) {
      return {'error': 'استجابة غير مفهومة من الخادم'};
    }
  }

  Future<Map<String, dynamic>> _get(String path, [Map<String, String>? q]) async {
    try {
      final r = await http.get(_uri(path, q)).timeout(const Duration(seconds: 8));
      return _decode(r);
    } on TimeoutException {
      return {'error': 'انتهت مهلة الاتصال بالخادم'};
    } catch (e) {
      return {'error': 'تعذر الوصول للخادم: $e'};
    }
  }

  Future<Map<String, dynamic>> _post(String path, Map<String, dynamic> body) async {
    try {
      final r = await http.post(
        _uri(path),
        headers: {'Content-Type': 'application/json; charset=utf-8'},
        body: jsonEncode(body),
      ).timeout(const Duration(seconds: 8));
      return _decode(r);
    } on TimeoutException {
      return {'error': 'انتهت مهلة الاتصال بالخادم'};
    } catch (e) {
      return {'error': 'تعذر الوصول للخادم: $e'};
    }
  }

  Future<Map<String, dynamic>> catalog() => _get('/api/catalog');

  /// دخول بحساب جديد أو استعادة جلسة سابقة بالتوكن
  Future<Map<String, dynamic>> join(String name, {String? savedToken}) async {
    final res = await _post('/api/join', {
      'name': name,
      if (savedToken != null) 'token': savedToken,
    });
    if (res['token'] != null) token = res['token'] as String?;
    return res;
  }

  Future<Map<String, dynamic>> player() =>
      _get('/api/player', {'token': token ?? ''});

  Future<Map<String, dynamic>> farm(String ownerId) => _get('/api/farm/$ownerId');

  /// تنفيذ إجراء عبر REST (مع ownerId لزيارة الجيران)
  Future<Map<String, dynamic>> action(Map<String, dynamic> payload) async {
    final res = await _post('/api/action', {'token': token ?? '', ...payload});
    return res;
  }

  /// تنفيذ إجراء عبر WebSocket مع مهلة انتظار النتيجة
  Future<Map<String, dynamic>> actionWs(Map<String, dynamic> payload) async {
    if (!wsOpen) return action(payload);
    final rid = ++_requestId;
    final completer = Completer<Map<String, dynamic>>();
    late final StreamSubscription sub;
    sub = messages.listen((m) {
      if (m['type'] == 'action_result' && m['requestId'] == rid) {
        sub.cancel();
        completer.complete(m);
      }
    });
    _ws!.sink.add(jsonEncode({'requestId': rid, ...payload}));
    Timer(const Duration(seconds: 8), () {
      if (!completer.isCompleted) {
        sub.cancel();
        completer.complete(action(payload)); // سقوط إلى REST عند الصمت
      }
    });
    return completer.future;
  }

  /// اتصال دائم بـ /ws مع إعادة اتصال تلقائي
  Future<void> connectWs() async {
    if (_disposed || _connecting) return;
    _connecting = true;
    try {
      final wsUrl = baseUrl
          .replaceFirst('http://', 'ws://')
          .replaceFirst('https://', 'wss://');
      final uri = Uri.parse('$wsUrl/ws${token != null ? '?token=$token' : ''}');
      final channel = WebSocketChannel.connect(uri);
      await channel.ready.timeout(const Duration(seconds: 6));
      _ws?.sink.close();
      _ws = channel;
      channel.stream.listen(
        (data) {
          try {
            _wsIn.add(jsonDecode(data as String) as Map<String, dynamic>);
          } catch (_) {}
        },
        onDone: () => _scheduleReconnect(),
        onError: (_) => _scheduleReconnect(),
      );
    } catch (_) {
      _scheduleReconnect();
    } finally {
      _connecting = false;
    }
  }

  void _scheduleReconnect() {
    if (_disposed) return;
    _reconnect?.cancel();
    _reconnect = Timer(const Duration(seconds: 3), connectWs);
  }

  void subscribe(String ownerId) {
    _ws?.sink.add(jsonEncode({'type': 'subscribe', 'ownerId': ownerId}));
  }

  void sendChat(String text) {
    _ws?.sink.add(jsonEncode({'type': 'action', 'action': 'chat', 'text': text}));
  }

  void dispose() {
    _disposed = true;
    _reconnect?.cancel();
    _ws?.sink.close();
    _wsIn.close();
  }
}

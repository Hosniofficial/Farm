/// نقطة الدخول: تحميل الحالة، شاشة الدخول العربية RTL، ثم شاشة المزرعة
import 'package:flutter/material.dart';

import 'state/game_state.dart';
import 'ui/farm_screen.dart';
import 'config.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final state = GameState(baseUrl: serverUrl);
  await state.bootstrap();
  runApp(HappyFarmApp(state: state));
}

class HappyFarmApp extends StatelessWidget {
  final GameState state;
  const HappyFarmApp({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'المزرعة السعيدة أونلاين',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF2F7A20)),
        scaffoldBackgroundColor: const Color(0xFF9EDC77),
      ),
      home: AnimatedBuilder(
        animation: state,
        builder: (_, __) => state.player == null ? LoginScreen(state: state) : FarmScreen(state: state),
      ),
    );
  }
}

class LoginScreen extends StatefulWidget {
  final GameState state;
  const LoginScreen({super.key, required this.state});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _name = TextEditingController();

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter, end: Alignment.bottomCenter,
              colors: [Color(0xFF58B7F0), Color(0xFF9EDC77)],
            ),
          ),
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const CircleAvatar(radius: 44, backgroundColor: Colors.white24, child: Text('🌻', style: TextStyle(fontSize: 44))),
                const SizedBox(height: 12),
                const Text('المزرعة السعيدة أونلاين',
                    style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Colors.white, shadows: [Shadow(blurRadius: 6, color: Colors.black26)])),
                const Text('روح 2010 يعيش من جديد — على هاتفك',
                    style: TextStyle(color: Colors.white70)),
                const SizedBox(height: 24),
                Card(
                  elevation: 4,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  child: Padding(
                    padding: const EdgeInsets.all(18),
                    child: Column(children: [
                      TextField(
                        controller: _name,
                        textAlign: TextAlign.right,
                        maxLength: 22,
                        decoration: const InputDecoration(
                          labelText: 'اسم مزرعتك',
                          prefixIcon: Icon(Icons.grass),
                          border: OutlineInputBorder(),
                        ),
                        onSubmitted: (_) => _go(),
                      ),
                      const SizedBox(height: 10),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton.icon(
                          style: FilledButton.styleFrom(backgroundColor: const Color(0xFF2F7A20), padding: const EdgeInsets.symmetric(vertical: 14)),
                          onPressed: _go,
                          icon: const Icon(Icons.agriculture),
                          label: const Text('ابدأ المزرعة', style: TextStyle(fontSize: 16)),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text('الخادم: ${state.api.baseUrl}', style: const TextStyle(fontSize: 11, color: Colors.black45)),
                    ]),
                  ),
                ),
              ]),
            ),
          ),
        ),
      ),
    );
  }

  void _go() {
    final name = _name.text.trim();
    if (name.length < 2) {
      widget.state.showToast('اكتب اسماً لمزرعتك (حرفان على الأقل)', true);
      return;
    }
    widget.state.login(name);
  }
}

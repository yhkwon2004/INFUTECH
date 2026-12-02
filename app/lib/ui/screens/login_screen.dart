import 'package:flutter/material.dart';
import '../../core/colors.dart';
import '../../main.dart';
import '../google/google_button.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _phone = TextEditingController(text: '010-1000-0001');
  final _pin = TextEditingController();
  late final _server = TextEditingController(text: appState.api.base);
  bool _busy = false, _showServer = false;
  String? _err;

  Future<void> _submit() async {
    setState(() {
      _busy = true;
      _err = null;
    });
    try {
      await appState.login(_phone.text, _pin.text, _server.text);
    } catch (e) {
      setState(() => _err = e.toString().contains('Failed host lookup') || e.toString().contains('XMLHttpRequest')
          ? '서버에 연결할 수 없어요. 서버 주소를 확인해 주세요.'
          : e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: appState, builder: (context, _) => _build(context));

  Widget _build(BuildContext context) {
    final pending = appState.pendingGoogle != null;
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [AppColors.gradientStart, AppColors.gradientEnd, AppColors.bg],
            stops: [0, .35, .35],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Column(children: [
                  Container(
                    width: 84,
                    height: 84,
                    decoration: BoxDecoration(color: Colors.white.withValues(alpha: .25), shape: BoxShape.circle),
                    child: const Icon(Icons.water_drop_rounded, size: 46, color: Colors.white),
                  ),
                  const SizedBox(height: 12),
                  const Text('MEDIPOLE',
                      style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, color: Colors.white, letterSpacing: 2)),
                  const Text('내 수액, 한눈에 · 언제든 간호사 호출', style: TextStyle(color: Colors.white, fontSize: 15)),
                  const SizedBox(height: 28),
                  Card(
                    elevation: 4,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        const Text('환자 로그인', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 4),
                        const Text('입원 때 받은 휴대폰 번호와 PIN 6자리를 입력하세요',
                            style: TextStyle(color: AppColors.sub)),
                        const SizedBox(height: 20),
                        if (appState.googleOn && !pending) ...[
                          const GoogleButton(),
                          const Padding(
                            padding: EdgeInsets.symmetric(vertical: 16),
                            child: Row(children: [
                              Expanded(child: Divider()),
                              Padding(padding: EdgeInsets.symmetric(horizontal: 10), child: Text('또는 휴대폰 번호로', style: TextStyle(color: AppColors.sub, fontSize: 13))),
                              Expanded(child: Divider()),
                            ]),
                          ),
                        ],
                        if (pending)
                          Container(
                            margin: const EdgeInsets.only(bottom: 16),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: const Color(0xFFE3F2FD), borderRadius: BorderRadius.circular(14)),
                            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              const Icon(Icons.link_rounded, color: AppColors.primary),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                  Text('${appState.pendingEmail ?? '구글 계정'} 을(를) 연결해요',
                                      style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                                  const SizedBox(height: 2),
                                  const Text('휴대폰 번호와 PIN으로 한 번 로그인하면, 다음부터 구글로 바로 들어와요.',
                                      style: TextStyle(color: AppColors.sub, fontSize: 13)),
                                  TextButton(
                                    onPressed: appState.cancelPendingGoogle,
                                    style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 32)),
                                    child: const Text('취소'),
                                  ),
                                ]),
                              ),
                            ]),
                          ),
                        if (appState.googleError != null && !pending)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: Text(appState.googleError!, style: const TextStyle(color: AppColors.critical)),
                          ),
                        TextField(
                          controller: _phone,
                          keyboardType: TextInputType.phone,
                          style: const TextStyle(fontSize: 20),
                          decoration: const InputDecoration(
                              labelText: '휴대폰 번호', prefixIcon: Icon(Icons.phone_iphone), border: OutlineInputBorder()),
                        ),
                        const SizedBox(height: 14),
                        TextField(
                          controller: _pin,
                          keyboardType: TextInputType.number,
                          obscureText: true,
                          maxLength: 6,
                          style: const TextStyle(fontSize: 22, letterSpacing: 8),
                          onSubmitted: (_) => _submit(),
                          decoration: const InputDecoration(
                              labelText: 'PIN 6자리', prefixIcon: Icon(Icons.lock_outline), border: OutlineInputBorder()),
                        ),
                        if (_showServer) ...[
                          const SizedBox(height: 4),
                          TextField(
                            controller: _server,
                            decoration: const InputDecoration(labelText: '서버 주소', border: OutlineInputBorder()),
                          ),
                        ],
                        if (_err != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 10),
                            child: Text(_err!, style: const TextStyle(color: AppColors.critical)),
                          ),
                        const SizedBox(height: 18),
                        SizedBox(
                          height: 58,
                          child: FilledButton(
                            onPressed: _busy ? null : _submit,
                            style: FilledButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                            ),
                            child: _busy
                                ? const CircularProgressIndicator(color: Colors.white)
                                : Text(pending ? '로그인하고 구글 연결' : '로그인', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                          ),
                        ),
                        TextButton(
                          onPressed: () => setState(() => _showServer = !_showServer),
                          child: Text(_showServer ? '서버 설정 닫기' : '서버 설정', style: const TextStyle(color: AppColors.sub)),
                        ),
                      ]),
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Text('시연: 010-1000-0001 ~ 0009 · PIN 123456', style: TextStyle(color: AppColors.sub, fontSize: 13)),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

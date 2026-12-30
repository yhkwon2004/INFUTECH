import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import '../../core/colors.dart';
import '../../data/api.dart';
import '../../main.dart';
import '../google/google_button.dart';
import '../widgets/app_info.dart';

/// 주소록이나 자동 완성의 +82 번호를 병동에서 사용하는 국내 번호로 변환한다.
/// 여러 번호를 함께 붙여 넣거나 국가 코드가 잘못된 경우에는 전송하지 않는다.
String? domesticPhone(String input) {
  var phone = input.replaceAll(RegExp(r'[\s().\-‐‑–]'), '');
  if (phone.startsWith('+82')) {
    phone = phone.substring(3);
    if (!phone.startsWith('0')) phone = '0$phone';
  }
  return RegExp(r'^01[0-9]{8,9}$').hasMatch(phone) ? phone : null;
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _phone = TextEditingController();
  final _pin = TextEditingController();
  final _pinFocus = FocusNode();
  bool _submitted = false;
  late final _server = TextEditingController(text: appState.api.base);
  bool _busy = false, _showServer = false, _hidePin = true;
  String? _err;

  @override
  void dispose() {
    _phone.dispose();
    _pin.dispose();
    _pinFocus.dispose();
    _server.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy) return;
    setState(() => _submitted = true);
    if (!_form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _err = null;
      _hidePin = true;
    });
    try {
      await appState.login(domesticPhone(_phone.text)!, _pin.text, _server.text);
    } on ApiException catch (e) {
      if (!mounted) return;
      if (e.status == 401 || e.status == 403 || e.status == 404) {
        _submitted = false;
        _pin.clear();
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) _pinFocus.requestFocus();
        });
      }
      _err = switch (e.status) {
        0 || 400 || 409 => e.message,
        401 || 403 || 404 => '등록된 휴대폰 번호와 PIN을 확인해 주세요.',
        429 => '요청이 많습니다. 잠시 후 다시 시도해 주세요.',
        _ => '로그인할 수 없습니다. 잠시 후 다시 시도해 주세요.',
      };
    } catch (_) {
      _err = '연결할 수 없습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.';
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _editing(String _) {
    if (_err != null) setState(() => _err = null);
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: appState,
    builder: (context, _) {
      final pending = appState.pendingGoogle != null;
      return Scaffold(
        backgroundColor: Colors.white,
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 32),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: AutofillGroup(
                  onDisposeAction: AutofillContextAction.cancel,
                  child: Form(
                    key: _form,
                    autovalidateMode: _submitted
                        ? AutovalidateMode.onUserInteraction
                        : AutovalidateMode.disabled,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Brand(),
                        const SizedBox(height: 32),
                        const Divider(height: 1),
                        const SizedBox(height: 32),
                        const Text(
                          '환자 로그인',
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -.5,
                            color: AppColors.navy,
                          ),
                        ),
                        const SizedBox(height: 12),
                        const Text(
                          '병동에 등록한 휴대폰 번호와 PIN으로\n수액 정보와 간호사 호출 내역을 확인하세요.',
                          style: TextStyle(color: AppColors.sub, height: 1.5),
                        ),
                        if (appState.callInterrupted) ...[
                          const SizedBox(height: 12),
                          Semantics(
                            liveRegion: true,
                            child: const Text(
                              '로그인이 만료되어 호출 접수를 확인할 수 없습니다. 병실 호출벨을 눌러 주세요.',
                              style: TextStyle(color: AppColors.critical, fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                        if (pending) ...[
                          const SizedBox(height: 16),
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: AppColors.soft,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('로그인하면 ${appState.pendingEmail ?? '선택한 Google 계정'} 계정이 연결됩니다.'),
                                TextButton(
                                  onPressed: _busy ? null : appState.cancelPendingGoogle,
                                  child: const Text('연결 취소'),
                                ),
                              ],
                            ),
                          ),
                        ],
                        const SizedBox(height: 32),
                        const ExcludeSemantics(
                          child: Text('휴대폰 번호', style: TextStyle(fontWeight: FontWeight.w600)),
                        ),
                        const SizedBox(height: 8),
                        Semantics(
                          label: '휴대폰 번호',
                          child: TextFormField(
                            controller: _phone,
                            enabled: !_busy,
                            keyboardType: TextInputType.phone,
                            textInputAction: TextInputAction.next,
                            autofillHints: const [AutofillHints.telephoneNumber],
                            enableIMEPersonalizedLearning: false,
                            onFieldSubmitted: (_) => _pinFocus.requestFocus(),
                            onChanged: _editing,
                            validator: (value) =>
                                domesticPhone(value ?? '') != null ? null : '휴대폰 번호 10~11자리를 입력해 주세요.',
                            decoration: const InputDecoration(hintText: '010-0000-0000', errorMaxLines: 3),
                          ),
                        ),
                        const SizedBox(height: 20),
                        const ExcludeSemantics(
                          child: Text('PIN 6자리', style: TextStyle(fontWeight: FontWeight.w600)),
                        ),
                        const SizedBox(height: 8),
                        Semantics(
                          label: 'PIN 6자리',
                          child: TextFormField(
                            controller: _pin,
                            focusNode: _pinFocus,
                            textInputAction: TextInputAction.done,
                            autofillHints: const [AutofillHints.password],
                            enableIMEPersonalizedLearning: false,
                            onChanged: _editing,
                            enabled: !_busy,
                            keyboardType: TextInputType.number,
                            obscureText: _hidePin,
                            enableSuggestions: false,
                            autocorrect: false,
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(6),
                            ],
                            validator: (value) => value?.length == 6 ? null : 'PIN 숫자 6자리를 입력해 주세요.',
                            onFieldSubmitted: (_) => _submit(),
                            decoration: InputDecoration(
                              hintText: '••••••',

                              errorMaxLines: 3,
                              suffixIcon: IconButton(
                                tooltip: _hidePin ? 'PIN 보기' : 'PIN 가리기',
                                onPressed: () => setState(() => _hidePin = !_hidePin),
                                icon: Icon(
                                  _hidePin ? Icons.visibility_outlined : Icons.visibility_off_outlined,
                                ),
                              ),
                            ),
                          ),
                        ),
                        if (_showServer && kDebugMode) ...[
                          const SizedBox(height: 16),
                          TextFormField(
                            controller: _server,
                            keyboardType: TextInputType.url,
                            decoration: const InputDecoration(labelText: '개발 서버 주소'),
                          ),
                        ],
                        if (_err != null || appState.googleError != null) ...[
                          const SizedBox(height: 12),
                          Semantics(
                            liveRegion: true,
                            child: Text(
                              _err ?? appState.googleError!,
                              style: const TextStyle(color: AppColors.critical),
                            ),
                          ),
                        ],
                        const SizedBox(height: 24),
                        FilledButton(
                          onPressed: _busy ? null : _submit,
                          child: _busy
                              ? const SizedBox.square(
                                  dimension: 24,
                                  child: CircularProgressIndicator(strokeWidth: 2, semanticsLabel: '로그인 중'),
                                )
                              : Text(pending ? '로그인하고 Google 연결' : '로그인'),
                        ),
                        if (appState.googleOn && !pending) ...[
                          const SizedBox(height: 16),
                          IgnorePointer(ignoring: _busy, child: const GoogleButton()),
                        ],
                        if (kDebugMode)
                          TextButton(
                            onPressed: () => setState(() => _showServer = !_showServer),
                            child: Text(_showServer ? '서버 설정 닫기' : '서버 설정'),
                          ),
                        const SizedBox(height: 24),
                        const Text(
                          'PIN을 잊으셨다면 담당 간호사에게 문의해 주세요.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppColors.sub),
                        ),
                        TextButton(onPressed: () => showAppInfo(context), child: const Text('이용 및 개인정보 안내')),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}

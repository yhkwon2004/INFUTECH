import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:stomp_dart_client/stomp_dart_client.dart';
import 'api.dart';
import 'google_auth.dart';
import 'models.dart';

/// 앱 상태: 로그인 · 내 상태 · 알림 · 실시간 연결(STOMP). 연결이 끊기면 10초 폴링으로 대신한다.
class AppState extends ChangeNotifier {
  final api = Api();
  PatientStatus? status;
  List<Notice> notices = [];
  bool live = false, ready = false, largeText = false;
  String? banner; // 화면 위에 잠깐 띄우는 안내
  StompClient? _stomp;
  Timer? _poll;
  String? _lastColor;

  // 구글 로그인 · 연결
  bool googleOn = false;
  String? pendingGoogle, pendingEmail; // 연결 대기 중인 구글 토큰 (휴대폰+PIN으로 한 번 로그인하면 연결)
  String? googleEmail; // 내 계정에 연결된 구글
  String? googleError;

  bool get loggedIn => api.token != null;

  Future<void> init({required bool isWeb, required bool isIOS}) async {
    await api.load();
    ready = true;
    notifyListeners();
    if (loggedIn) _start();
    await setupGoogle(isWeb: isWeb, isIOS: isIOS);
  }

  /// 서버에 구글 클라이언트 ID가 있으면 구글 로그인을 켠다
  Future<void> setupGoogle({required bool isWeb, required bool isIOS}) async {
    try {
      final id = await api.googleClientId();
      if (id.isEmpty) return;
      await GoogleAuth.instance.init(id, isWeb: isWeb, isIOS: isIOS);
      GoogleAuth.instance.credentials.listen(_onGoogle);
      GoogleAuth.instance.errors.listen((e) {
        googleError = e;
        notifyListeners();
      });
      googleOn = true;
      notifyListeners();
    } catch (_) {/* 서버 미연결 — 아이디 로그인만 */}
  }

  Future<void> _onGoogle(String credential) async {
    googleError = null;
    try {
      if (loggedIn) {
        await api.linkGoogle(credential); // 로그인 상태: 내 계정에 연결
        await loadGoogleLink();
      } else {
        await api.googleLogin(credential);
        _start();
      }
    } on ApiException catch (e) {
      if (e.code == 'NOT_LINKED') {
        pendingGoogle = credential;
        pendingEmail = e.body['email'] as String?;
      } else {
        googleError = e.message;
      }
    } catch (e) {
      googleError = '$e';
    }
    notifyListeners();
  }

  void cancelPendingGoogle() {
    pendingGoogle = pendingEmail = null;
    notifyListeners();
  }

  Future<void> loadGoogleLink() async {
    try {
      googleEmail = await api.linkedGoogleEmail();
    } catch (_) {}
    notifyListeners();
  }

  Future<void> unlinkGoogle() async {
    await api.unlinkGoogle();
    if (googleOn) await GoogleAuth.instance.signOut();
    await loadGoogleLink();
  }

  Future<void> login(String phone, String pin, String base) async {
    await api.login(phone, pin, base, googleCredential: pendingGoogle);
    pendingGoogle = pendingEmail = null;
    notifyListeners();
    _start();
  }

  Future<void> logout() async {
    _stop();
    await api.logout();
    status = null;
    notices = [];
    googleEmail = null;
    if (googleOn) await GoogleAuth.instance.signOut();
    notifyListeners();
  }

  void toggleText() {
    largeText = !largeText;
    notifyListeners();
  }

  Future<void> refresh() async {
    try {
      _apply(await api.status());
      notices = await api.notices();
      notifyListeners();
    } on ApiException catch (e) {
      if (e.status == 401) await logout();
    } catch (e) {
      debugPrint('refresh 실패: $e'); // 네트워크 오류 — 다음 주기에 다시
    }
  }

  Future<String> callNurse() async {
    final m = await api.callNurse();
    await refresh();
    return m;
  }

  void dismissBanner() {
    banner = null;
    notifyListeners();
  }

  void _apply(PatientStatus s) {
    if (_lastColor != null && _lastColor != s.color) {
      if (s.color == 'RED') banner = '수액 상태를 간호사에게 자동으로 알렸어요. 곧 와요.';
      if (s.color == 'ORANGE') banner = '수액이 얼마 남지 않았어요. 간호사가 교체를 준비해요.';
      if (s.color == 'GREEN' && _lastColor == 'RED') banner = '다시 정상적으로 들어가고 있어요.';
    }
    _lastColor = s.color;
    status = s;
  }

  void _start() {
    refresh();
    loadGoogleLink();
    _poll?.cancel();
    _poll = Timer.periodic(const Duration(seconds: 10), (_) {
      if (!live) refresh();
    });
    _stomp?.deactivate();
    _stomp = StompClient(
      config: StompConfig(
        url: api.wsUrl,
        stompConnectHeaders: {'Authorization': 'Bearer ${api.token}'},
        reconnectDelay: const Duration(seconds: 4),
        heartbeatIncoming: const Duration(seconds: 10),
        heartbeatOutgoing: const Duration(seconds: 10),
        onConnect: (f) {
          live = true;
          notifyListeners();
          _stomp?.subscribe(
            destination: '/topic/patient/${api.patientId}',
            callback: (frame) {
              final d = jsonDecode(frame.body ?? '{}');
              if (d['type'] == 'status') {
                _apply(PatientStatus.fromJson(d['status']));
                notifyListeners();
              }
            },
          );
          refresh();
        },
        onWebSocketDone: () {
          live = false;
          notifyListeners();
        },
        onWebSocketError: (_) {
          live = false;
          notifyListeners();
        },
        onStompError: (_) {
          live = false;
          notifyListeners();
        },
      ),
    );
    _stomp!.activate();
  }

  void _stop() {
    _poll?.cancel();
    _stomp?.deactivate();
    _stomp = null;
    live = false;
  }

  @override
  void dispose() {
    _stop();
    super.dispose();
  }
}

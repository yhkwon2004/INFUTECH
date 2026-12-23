import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:stomp_dart_client/stomp_dart_client.dart';

import 'api.dart';
import 'google_auth.dart';
import 'notify.dart';
import 'models.dart';

/// 앱 상태: 로그인 · 내 상태 · 알림 · 실시간 연결(STOMP). 연결이 끊기면 10초 폴링으로 대신한다.
class AppState extends ChangeNotifier {
  AppState({Api? api}) : api = api ?? Api();
  final Api api;
  PatientStatus? status;
  List<Notice> notices = [];
  bool live = false, ready = false, largeText = false;
  String? banner; // 화면 위에 잠깐 띄우는 안내
  StompClient? _stomp;
  Timer? _poll, _expiry;
  int _session = 0, _statusRequest = 0, _noticeRequest = 0;
  DateTime? lastReceived;
  bool statusFailed = false, noticesFailed = false, noticesLoaded = false;
  int? _callId;
  bool _calling = false, callInterrupted = false;
  StreamSubscription<String>? _credentials, _googleErrors;

  bool get awaitingNurse =>
      _callId != null || notices.any((n) => n.type == 'NURSE_CALL' && n.status == 'OPEN');

  String? _lastColor;

  // 구글 로그인 · 연결
  bool googleOn = false;
  String? pendingGoogle, pendingEmail; // 연결 대기 중인 구글 토큰 (휴대폰+PIN으로 한 번 로그인하면 연결)
  String? googleEmail; // 내 계정에 연결된 구글
  String? googleError;

  bool get loggedIn => api.token != null;

  Future<void> init({required bool isWeb, required bool isIOS}) async {
    await api.load();
    await Notify.instance.init();
    ready = true;
    notifyListeners();
    if (loggedIn) _start();
    await setupGoogle(isWeb: isWeb, isIOS: isIOS);
  }

  /// 서버에 구글 클라이언트 ID가 있으면 구글 로그인을 켠다
  Future<void> setupGoogle({required bool isWeb, required bool isIOS}) async {
    try {
      final id = await api.googleClientId();
      if (id.isEmpty || (isIOS && const String.fromEnvironment('GOOGLE_IOS_CLIENT_ID').isEmpty)) return;
      await GoogleAuth.instance.init(id, isWeb: isWeb, isIOS: isIOS);
      _credentials = GoogleAuth.instance.credentials.listen(_onGoogle);
      _googleErrors = GoogleAuth.instance.errors.listen((e) {
        googleError = e;
        notifyListeners();
      });
      googleOn = true;
      notifyListeners();
    } catch (_) {
      /* 서버 미연결 — 아이디 로그인만 */
    }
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
    } catch (_) {
      googleError = 'Google 인증에 실패했어요. 다시 시도해 주세요.';
    }
    notifyListeners();
  }

  void cancelPendingGoogle() {
    pendingGoogle = pendingEmail = null;
    notifyListeners();
  }

  Future<void> loadGoogleLink() async {
    final session = _session;
    try {
      final email = await api.linkedGoogleEmail();
      if (session != _session) return;
      googleEmail = email;
      notifyListeners();
    } catch (_) {}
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
    callInterrupted = _calling;
    _calling = false;
    _stop();
    status = null;
    lastReceived = null;
    statusFailed = noticesFailed = noticesLoaded = false;
    notices = [];
    _callId = null;
    _lastColor = banner = googleEmail = googleError = pendingGoogle = pendingEmail = null;
    final logout = api.logout();
    notifyListeners();
    await logout;
    await Notify.instance.clear();
    if (googleOn) await GoogleAuth.instance.signOut();
  }

  void toggleText() {
    largeText = !largeText;
    notifyListeners();
  }

  /// 상태와 알림의 실패를 분리한다. STOMP에는 상태만 오므로 알림은 항상 갱신한다.
  Future<void> refresh({bool includeStatus = true}) async {
    if (!loggedIn) return;
    await Future.wait([if (includeStatus) _refreshStatus(), _refreshNotices()]);
  }

  Future<void> _refreshStatus() async {
    final session = _session, request = ++_statusRequest;
    try {
      final next = await api.status();
      if (session == _session && request == _statusRequest) _apply(next);
    } catch (e) {
      if (session != _session || request != _statusRequest) return;
      if (e is ApiException && e.status == 401) return logout();
      statusFailed = true;
      notifyListeners();
    }
  }

  Future<void> _refreshNotices() async {
    final session = _session, request = ++_noticeRequest;
    try {
      final next = await api.notices();
      if (session != _session || request != _noticeRequest) return;
      final before = {for (final n in notices) n.id: n.status};
      for (final n in next.where((n) => n.type == 'NURSE_CALL')) {
        if (n.status == 'ACKED' && (before[n.id] == 'OPEN' || n.id == _callId)) {
          banner = '간호사가 호출을 확인했어요.';
          Notify.instance.show('MEDIPOLE', banner!);
        }
        if (n.id == _callId && n.status != 'OPEN') _callId = null;
      }
      notices = next;
      noticesFailed = false;
      noticesLoaded = true;
    } catch (e) {
      if (session != _session || request != _noticeRequest) return;
      if (e is ApiException && e.status == 401) return logout();
      noticesFailed = true;
    }
    notifyListeners();
  }

  Future<void> callNurse() async {
    if (_calling) return;
    _calling = true;
    final session = _session;
    try {
      final id = await api.callNurse();
      if (session != _session) return;
      _callId = id;
      banner = null;
      notifyListeners();
      // POST 성공을 먼저 표시한다. 이후 조회 실패를 호출 실패로 오인하지 않는다.
      unawaited(_refreshNotices());
    } on ApiException catch (e) {
      if (session == _session && e.status == 401) await logout();
      rethrow;
    } finally {
      if (session == _session) _calling = false;
    }
  }

  void dismissBanner() {
    banner = null;
    notifyListeners();
  }

  void _apply(PatientStatus next) {
    if (next.patientId != api.patientId) return;
    final previousTime = status?.serverTime;
    if (previousTime != null && next.serverTime != null && next.serverTime!.isBefore(previousTime)) return;
    // 새 실시간 상태가 도착하면 그 전에 시작한 REST 응답을 무시한다.
    _statusRequest++;
    if (_lastColor != null && _lastColor != next.color) {
      final msg = switch (next.color) {
        'RED' => '수액 상태를 확인해 주세요. 간호사에게 알려 주세요.',
        'ORANGE' => '수액 상태를 확인해 주세요.',
        _ => null,
      };
      if (msg != null) Notify.instance.show('MEDIPOLE · 내 수액', msg, urgent: next.color == 'RED');
    }
    _lastColor = next.color;
    status = next;
    lastReceived = DateTime.now();
    statusFailed = false;
    _expiry?.cancel();
    _expiry = Timer(const Duration(seconds: 30), () {
      statusFailed = true;
      notifyListeners();
    });
    notifyListeners();
  }

  void _start() {
    _stop();
    callInterrupted = false;
    final session = _session;
    refresh();
    loadGoogleLink();
    _poll = Timer.periodic(const Duration(seconds: 10), (_) {
      final last = lastReceived;
      refresh(
        includeStatus:
            !live || statusFailed || last == null || DateTime.now().difference(last).inSeconds >= 10,
      );
    });
    void disconnected() {
      if (session != _session) return;
      live = false;
      notifyListeners();
    }

    _stomp = StompClient(
      config: StompConfig(
        url: api.wsUrl,
        stompConnectHeaders: {'Authorization': 'Bearer ${api.token}'},
        reconnectDelay: const Duration(seconds: 4),
        heartbeatIncoming: const Duration(seconds: 10),
        heartbeatOutgoing: const Duration(seconds: 10),
        onConnect: (f) {
          if (session != _session) return;
          live = true;
          notifyListeners();
          _stomp?.subscribe(
            destination: '/topic/patient/${api.patientId}',
            callback: (frame) {
              if (session != _session) return;
              try {
                final d = jsonDecode(frame.body ?? '{}');
                if (d['type'] == 'status') _apply(PatientStatus.fromJson(d['status']));
              } catch (_) {
                debugPrint('수액 상태 메시지 형식 오류');
              }
            },
          );
          refresh();
        },
        onWebSocketDone: disconnected,
        onWebSocketError: (_) => disconnected(),
        onStompError: (_) => disconnected(),
      ),
    );
    _stomp!.activate();
  }

  void _stop() {
    _session++;
    _poll?.cancel();
    _expiry?.cancel();
    _stomp?.deactivate();
    _stomp = null;
    live = false;
  }

  @override
  void dispose() {
    _stop();
    _credentials?.cancel();
    _googleErrors?.cancel();
    super.dispose();
  }
}

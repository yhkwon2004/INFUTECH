import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'models.dart';

class ApiException implements Exception {
  final int status;
  final String message;
  final Map<String, dynamic> body;
  ApiException(this.status, this.message, [this.body = const {}]);
  String? get code => body['error'] as String?;
  @override
  String toString() => message;
}

class _Session {
  _Session(this.token, this.patientId, this.expires);
  final String token;
  final int patientId, expires;
  bool get expired => expires <= DateTime.now().millisecondsSinceEpoch ~/ 1000;

  // 로컬에서는 만료와 환자 일치 여부만 확인한다. 서명 검증과 인가는 서버가 담당한다.
  static _Session? parse(Object? token, Object? id) {
    if (id is! int || id <= 0 || token is! String) return null;
    final parts = token.split('.');
    if (parts.length != 3 || parts.any((s) => s.isEmpty || s.contains(RegExp(r'[^A-Za-z0-9_-]')))) {
      return null;
    }
    try {
      final claims = jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(parts[1]))));
      if (claims case {'sub': String sub, 'role': 'PATIENT', 'exp': int exp}) {
        final session = _Session(token, id, exp);
        if (sub == 'patient:$id' && !session.expired) return session;
      }
    } on FormatException {
      // 원본 토큰이 포함될 수 있는 파싱 오류를 노출하지 않는다.
    }
    return null;
  }
}

/// 운영 빌드에서는 --dart-define=API_BASE 로 정한 HTTPS 서버만 사용한다.
class Api {
  static const _defaultBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'https://infutech-server.vercel.app',
  );
  static const _storage = FlutterSecureStorage(
    iOptions: IOSOptions(accessibility: KeychainAccessibility.unlocked_this_device),
  );
  static const _sessionKey = 'medipole.session.v1';
  static const _restoreKey = 'medipole.restoreSession';

  Api({bool allowServerOverride = true, bool persistSession = true})
    : _debugServer = kDebugMode && allowServerOverride,
      _persist = !kIsWeb && persistSession,
      _base = _origin(_defaultBase, kDebugMode && allowServerOverride) ?? '';

  final bool _debugServer, _persist;
  String _base;
  _Session? _current;
  int _generation = 0;
  Future<void> _pending = Future.value();

  String get base => _base;
  String? get token => _current?.token;
  int? get patientId => _current?.patientId;

  static String? _origin(String input, bool debugServer) {
    final raw = input.trim();
    // 경로, 사용자 정보, 쿼리, 프래그먼트가 없는 호스트와 포트만 받는다.
    if (!RegExp(
      r'^https?://(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]+)?/*$',
      caseSensitive: false,
    ).hasMatch(raw)) {
      return null;
    }
    final uri = Uri.tryParse(raw);
    if (uri == null ||
        uri.host.isEmpty ||
        uri.port < 1 ||
        uri.port > 65535 ||
        (!debugServer && uri.scheme != 'https')) {
      return null;
    }
    return uri.origin;
  }

  void setBase(String serverBase) {
    final next = _origin(serverBase, _debugServer);
    if (next == null || (!_debugServer && next != _base)) {
      throw ApiException(400, '서버 주소를 확인해 주세요.');
    }
    if (next == _base) return;
    if (_current != null) throw ApiException(409, '로그아웃 후 서버를 변경해 주세요.');
    _generation++;
    _base = next;
  }

  // 저장과 삭제를 순서대로 실행해 늦게 끝난 로그인 저장이 로그아웃을 되돌리지 않게 한다.
  Future<void> _enqueue(Future<void> Function() action) {
    final next = _pending.then((_) => action());
    _pending = next.catchError((_) {});
    return next;
  }

  Future<void> load() {
    final generation = ++_generation;
    _current = null;
    return _enqueue(() async {
      try {
        final prefs = await SharedPreferences.getInstance();
        final legacy = prefs.containsKey('token') || prefs.containsKey('pid');
        for (final key in ['token', 'pid', 'base', 'pin']) {
          if (prefs.containsKey(key)) await prefs.remove(key);
        }
        if (!_persist) return;
        if (!legacy && _base.isNotEmpty && prefs.getBool(_restoreKey) == true) {
          final raw = await _storage.read(key: _sessionKey);
          final data = raw == null ? null : jsonDecode(raw);
          if (data is Map && data['base'] == _base) {
            final session = _Session.parse(data['token'], data['pid']);
            if (session != null) {
              if (generation == _generation) _current = session;
              return;
            }
          }
        }
      } catch (_) {
        // 저장소가 잠겼거나 데이터가 손상됐으면 다시 로그인한다.
      }
      await _forget();
    });
  }

  Future<void> _forget() async {
    if (!_persist) return;
    // 보안 저장소 삭제가 실패해도 다음 실행에서 이전 세션을 복원하지 않는다.
    try {
      await (await SharedPreferences.getInstance()).remove(_restoreKey);
    } catch (_) {}
    try {
      await _storage.delete(key: _sessionKey);
    } catch (_) {}
  }

  Future<void> logout() {
    _generation++;
    _current = null;
    return _enqueue(_forget);
  }

  void _checkCurrent(int generation) {
    if (generation != _generation) throw ApiException(409, '로그인 상태가 변경됐어요.');
  }

  Future<void> _authenticate(String path, Map<String, dynamic> body) async {
    final generation = ++_generation;
    if (_current != null) {
      _current = null;
      await _enqueue(_forget);
      _checkCurrent(generation);
    }
    final r = await _send('POST', path, body: body, public: true);
    _checkCurrent(generation);
    if (r is! Map || r['user'] is! Map) throw ApiException(502, '로그인 응답을 확인할 수 없어요.');
    if (r['user']['role'] != 'PATIENT') throw ApiException(403, '간호사 계정은 웹 대시보드에서 로그인하세요.');
    final session = _Session.parse(r['token'], r['user']['id']);
    if (session == null) throw ApiException(401, '로그인 정보가 올바르지 않거나 만료됐어요.');
    await _enqueue(() async {
      _checkCurrent(generation);
      if (_persist) {
        try {
          await _storage.write(
            key: _sessionKey,
            value: jsonEncode({'base': _base, 'pid': session.patientId, 'token': session.token}),
          );
          final prefs = await SharedPreferences.getInstance();
          if (!await prefs.setBool(_restoreKey, true)) throw StateError('restore');
        } catch (_) {
          await _forget();
          throw ApiException(0, '로그인 정보를 안전하게 저장할 수 없어요. 다시 시도해 주세요.');
        }
        if (generation != _generation) await _forget();
      }
      _checkCurrent(generation);
      _current = session;
    });
  }

  Future<void> login(String phone, String pin, String serverBase, {String? googleCredential}) async {
    setBase(serverBase);
    await _authenticate('/auth/patient-login', {
      'phone': phone,
      'pin': pin,
      'googleCredential': googleCredential,
    });
  }

  Future<void> googleLogin(String credential) => _authenticate('/auth/google', {'credential': credential});

  Future<dynamic> _send(String method, String path, {Object? body, bool public = false}) async {
    final generation = _generation;
    if (_base.isEmpty) throw ApiException(400, '서버 주소를 확인해 주세요.');
    final session = _current;
    if (!public && (session == null || session.expired)) {
      throw ApiException(401, '다시 로그인해 주세요.');
    }
    final req = http.Request(method, Uri.parse('$_base/api/v1$path'))
      ..followRedirects = false
      ..headers['Content-Type'] = 'application/json';
    if (!public) req.headers['Authorization'] = 'Bearer ${session!.token}';
    if (method == 'POST') req.body = jsonEncode(body ?? {});
    final http.Response res;
    try {
      res = await req.send().then(http.Response.fromStream).timeout(const Duration(seconds: 8));
    } catch (_) {
      throw ApiException(0, '서버에 연결할 수 없어요. 연결 상태를 확인해 주세요.');
    }
    _checkCurrent(generation);
    dynamic data;
    try {
      if (res.bodyBytes.isNotEmpty) data = jsonDecode(utf8.decode(res.bodyBytes));
    } on FormatException {
      if (res.statusCode >= 200 && res.statusCode < 300) throw ApiException(502, '서버 응답을 확인할 수 없어요.');
    }
    if (res.statusCode >= 200 && res.statusCode < 300) return data;
    // 서버가 돌려준 인증 정보나 예외 원문을 화면에 노출하지 않는다.
    if (path == '/auth/google' && res.statusCode == 409 && data is Map && data['error'] == 'NOT_LINKED') {
      throw ApiException(409, '아직 연결되지 않은 구글 계정이에요.', {
        'error': 'NOT_LINKED',
        if (data['email'] is String) 'email': data['email'],
      });
    }
    final message = switch (res.statusCode) {
      401 when path == '/auth/patient-login' => '휴대폰 번호 또는 PIN을 확인해 주세요.',
      401 => '다시 로그인해 주세요.',
      409 when path == '/me/call-nurse' => '침상을 확인할 수 없어요. 병동에 직접 연락해 주세요.',
      409 => '이미 연결된 계정이에요.',
      _ => '요청을 처리할 수 없어요. (${res.statusCode})',
    };
    throw ApiException(res.statusCode, message);
  }

  Future<String> googleClientId() async {
    final r = await _send('GET', '/auth/providers', public: true);
    return r['google']['enabled'] == true ? r['google']['clientId'] as String : '';
  }

  Future<String?> linkedGoogleEmail() async {
    final xs = (await _send('GET', '/auth/links')) as List;
    final g = xs.where((x) => x['provider'] == 'GOOGLE');
    return g.isEmpty ? null : g.first['email'] as String;
  }

  Future<void> linkGoogle(String credential) =>
      _send('POST', '/auth/links/google', body: {'credential': credential});
  Future<void> unlinkGoogle() => _send('DELETE', '/auth/links/google');

  Future<PatientStatus> status() async => PatientStatus.fromJson(await _send('GET', '/me/status'));

  Future<List<Notice>> notices() async =>
      ((await _send('GET', '/me/alerts')) as List).map((e) => Notice.fromJson(e)).toList();

  Future<int> callNurse() async => (await _send('POST', '/me/call-nurse'))['alertId'];

  String get wsUrl => '${base.replaceFirst(RegExp(r'^http'), 'ws')}/ws';
}

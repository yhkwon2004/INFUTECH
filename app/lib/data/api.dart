import 'dart:convert';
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

/// REST 호출. 서버 주소는 로그인 화면에서 바꿀 수 있다 (기본값은 --dart-define=API_BASE).
class Api {
  /// 기본은 운영 서버. 로컬 개발은 --dart-define=API_BASE=http://localhost:8081
  static const _defaultBase = String.fromEnvironment('API_BASE', defaultValue: 'https://infutech-server.vercel.app');
  String base = _defaultBase;
  String? token;
  int? patientId;

  Future<void> load() async {
    final p = await SharedPreferences.getInstance();
    base = p.getString('base') ?? _defaultBase;
    token = p.getString('token');
    patientId = p.getInt('pid');
  }

  Future<void> _save() async {
    final p = await SharedPreferences.getInstance();
    await p.setString('base', base);
    if (token == null) {
      await p.remove('token');
      await p.remove('pid');
    } else {
      await p.setString('token', token!);
      await p.setInt('pid', patientId!);
    }
  }

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<dynamic> _send(String method, String path, [Object? body]) async {
    final uri = Uri.parse('$base/api/v1$path');
    final req = switch (method) {
      'POST' => http.post(uri, headers: _headers, body: jsonEncode(body ?? {})),
      'DELETE' => http.delete(uri, headers: _headers),
      _ => http.get(uri, headers: _headers),
    };
    final res = await req.timeout(const Duration(seconds: 10));
    final text = utf8.decode(res.bodyBytes);
    if (res.statusCode >= 400) {
      String msg = '요청 실패 (${res.statusCode})';
      Map<String, dynamic> b = const {};
      try {
        b = Map<String, dynamic>.from(jsonDecode(text));
        msg = b['message'] ?? msg;
      } catch (_) {}
      throw ApiException(res.statusCode, msg, b);
    }
    return text.isEmpty ? null : jsonDecode(text);
  }

  void setBase(String serverBase) => base = serverBase.trim().replaceAll(RegExp(r'/+$'), '');

  /// googleCredential 을 같이 보내면 로그인하면서 구글 계정을 연결한다
  Future<void> login(String phone, String pin, String serverBase, {String? googleCredential}) async {
    setBase(serverBase);
    _session(await _send('POST', '/auth/patient-login', {'phone': phone, 'pin': pin, 'googleCredential': googleCredential}));
    await _save();
  }

  /// 구글 로그인. 연결 전이면 ApiException(code: NOT_LINKED, body.email)
  Future<void> googleLogin(String credential) async {
    _session(await _send('POST', '/auth/google', {'credential': credential}));
    await _save();
  }

  void _session(dynamic r) {
    if (r['user']['role'] != 'PATIENT') throw ApiException(403, '간호사 계정은 웹 대시보드에서 로그인하세요');
    token = r['token'];
    patientId = r['user']['id'];
  }

  Future<String> googleClientId() async {
    final r = await _send('GET', '/auth/providers');
    return r['google']['enabled'] == true ? r['google']['clientId'] as String : '';
  }

  Future<String?> linkedGoogleEmail() async {
    final xs = (await _send('GET', '/auth/links')) as List;
    final g = xs.where((x) => x['provider'] == 'GOOGLE');
    return g.isEmpty ? null : g.first['email'] as String;
  }

  Future<void> linkGoogle(String credential) => _send('POST', '/auth/links/google', {'credential': credential});
  Future<void> unlinkGoogle() => _send('DELETE', '/auth/links/google');

  Future<void> logout() async {
    token = null;
    patientId = null;
    await _save();
  }

  Future<PatientStatus> status() async => PatientStatus.fromJson(await _send('GET', '/me/status'));

  Future<List<Notice>> notices() async =>
      ((await _send('GET', '/me/alerts')) as List).map((e) => Notice.fromJson(e)).toList();

  Future<String> callNurse() async => (await _send('POST', '/me/call-nurse'))['message'];

  /// STOMP 엔드포인트 (http→ws)
  String get wsUrl => '${base.replaceFirst(RegExp(r'^http'), 'ws')}/ws';
}

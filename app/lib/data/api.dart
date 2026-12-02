import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'models.dart';

class ApiException implements Exception {
  final int status;
  final String message;
  ApiException(this.status, this.message);
  @override
  String toString() => message;
}

/// REST 호출. 서버 주소는 로그인 화면에서 바꿀 수 있다 (기본값은 --dart-define=API_BASE).
class Api {
  static const _defaultBase = String.fromEnvironment('API_BASE', defaultValue: 'http://localhost:8081');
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
    final req = method == 'POST'
        ? http.post(uri, headers: _headers, body: jsonEncode(body ?? {}))
        : http.get(uri, headers: _headers);
    final res = await req.timeout(const Duration(seconds: 10));
    final text = utf8.decode(res.bodyBytes);
    if (res.statusCode >= 400) {
      String msg = '요청 실패 (${res.statusCode})';
      try {
        msg = jsonDecode(text)['message'] ?? msg;
      } catch (_) {}
      throw ApiException(res.statusCode, msg);
    }
    return text.isEmpty ? null : jsonDecode(text);
  }

  Future<void> login(String phone, String pin, String serverBase) async {
    base = serverBase.trim().replaceAll(RegExp(r'/+$'), '');
    final r = await _send('POST', '/auth/patient-login', {'phone': phone, 'pin': pin});
    token = r['token'];
    patientId = r['user']['id'];
    await _save();
  }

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

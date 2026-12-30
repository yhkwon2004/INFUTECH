import 'dart:async';
import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:medipole/data/api.dart';
import 'package:shared_preferences/shared_preferences.dart';

String token({int id = 7, int? expires, String role = 'PATIENT'}) {
  final payload = jsonEncode({
    'sub': 'patient:$id',
    'role': role,
    'exp': expires ?? DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600,
  });
  return 'header.${base64Url.encode(utf8.encode(payload)).replaceAll('=', '')}.signature';
}

http.Response reply(String jwt, {int id = 7, String role = 'PATIENT'}) => http.Response(
  jsonEncode({
    'token': jwt,
    'user': {'id': id, 'role': role},
  }),
  200,
);

Future<T> mock<T>(Future<T> Function() action, MockClientHandler handle) =>
    http.runWithClient(action, () => MockClient(handle));

Future<void> login(Api api, String jwt) => mock(
  () => api.login('test-phone', 'test-pin', api.base, googleCredential: 'test-google'),
  (_) async => reply(jwt),
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late Map<String, String> secure;
  late SharedPreferences prefs;
  late Api api;
  final rejected = throwsA(isA<ApiException>());

  setUp(() async {
    secure = {};
    FlutterSecureStorage.setMockInitialValues(secure);
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
    api = Api();
  });

  test('이전 설치의 평문 인증 정보와 서버 주소는 복원하지 않고 제거한다', () async {
    await prefs.setString('token', token());
    await prefs.setInt('pid', 7);
    await prefs.setString('base', 'https://foreign.invalid');
    await prefs.setString('pin', 'test-pin');
    await prefs.setBool('largeText', true);
    final configured = api.base;
    await api.load();
    expect(api.base, configured);
    expect(api.patientId, isNull);
    expect(api.token, isNull);
    expect(prefs.getKeys(), {'largeText'});
    expect(secure, isEmpty);
  });

  test('모바일은 주소, 번호와 토큰만 함께 보관하고 로그아웃 시 즉시 무효화한다', () async {
    final jwt = token();
    await login(api, jwt);
    expect(secure, hasLength(1));
    expect(jsonDecode(secure.values.single), {'base': api.base, 'pid': 7, 'token': jwt});
    expect(prefs.getKeys().map(prefs.get), [true]);
    final restored = Api();
    await restored.load();
    expect(restored.patientId, 7);
    expect(restored.token, jwt);
    final done = restored.logout();
    expect(restored.token, isNull);
    expect(restored.patientId, isNull);
    await done;
    expect(secure, isEmpty);
    expect(prefs.getKeys(), isEmpty);
    await restored.load();
    expect(restored.token, isNull);
  });

  test('웹과 같은 메모리 세션은 재시작 시 사라진다', () async {
    final browser = Api(persistSession: false);
    await login(browser, token());
    expect(browser.patientId, 7);
    expect(secure, isEmpty);
    expect(prefs.getKeys(), isEmpty);
    await browser.load();
    expect(browser.token, isNull);
  });

  test('서버, 환자, 역할, 만료 시각 또는 저장 형식이 잘못된 세션은 폐기한다', () async {
    final valid = {'base': api.base, 'pid': 7, 'token': token()};
    for (final invalid in [
      'not-json',
      jsonEncode({...valid, 'base': 'https://foreign.invalid'}),
      jsonEncode({...valid, 'pid': 8}),
      jsonEncode({...valid, 'pid': -1}),
      jsonEncode({...valid, 'token': token(role: 'NURSE')}),
      jsonEncode({...valid, 'token': token(expires: 1)}),
      jsonEncode({...valid, 'token': 'header.broken.signature'}),
    ]) {
      await login(api, token());
      secure[secure.keys.single] = invalid;
      await api.load();
      expect(api.token, isNull);
      expect(api.patientId, isNull);
      expect(secure, isEmpty);
    }
  });

  test('잘못된 로그인 응답으로 세션을 열거나 오류에 인증 정보를 노출하지 않는다', () async {
    for (final response in [
      reply(token(expires: 1)),
      reply(token(), role: 'NURSE'),
      reply(token(), id: 8),
      reply(token(id: 0), id: 0),
      reply('sensitive-value'),
      http.Response('{"message":"sensitive-value","token":"sensitive-value"}', 401),
      http.Response('sensitive-value', 200),
    ]) {
      await expectLater(
        mock(() => api.googleLogin('credential'), (_) async => response),
        throwsA(
          isA<ApiException>()
              .having((e) => e.message, 'message', isNot(contains('sensitive-value')))
              .having((e) => e.body, 'body', isEmpty),
        ),
      );
      expect(api.token, isNull);
      expect(secure, isEmpty);
    }
  });

  test('서버 주소는 빌드 설정으로 제한하고 개발용 주소도 출처만 허용한다', () {
    final release = Api(allowServerOverride: false);
    expect(release.base, startsWith('https://'));
    expect(release.wsUrl, startsWith('wss://'));
    expect(() => release.setBase('http://localhost:8081'), rejected);
    expect(() => release.setBase('https://foreign.invalid'), rejected);
    api.setBase('  http://LOCALHOST:8081/// ');
    expect(api.base, 'http://localhost:8081');
    expect(api.wsUrl, 'ws://localhost:8081/ws');
    for (final address in [
      '',
      'https://',
      'javascript:alert(1)',
      'https://user@host',
      'https://host/path',
      'https://host?x=1',
      'https://host#x',
      'https://host%40name',
      'https://host:99999',
      'https://ho st',
    ]) {
      expect(() => api.setBase(address), rejected);
      expect(api.base, 'http://localhost:8081');
    }
  });

  test('인증은 지정한 서버로만 보내고 리디렉션과 공개 API에 전달하지 않는다', () async {
    final jwt = token();
    await login(api, jwt);
    expect(() => api.setBase('https://foreign.invalid'), rejected);
    final requests = <http.Request>[];
    Future<http.Response> handle(http.Request request) async {
      requests.add(request);
      if (request.url.path.endsWith('providers')) return http.Response('{"google":{"enabled":false}}', 200);
      if (request.url.path.endsWith('call-nurse')) return http.Response('{"alertId":23}', 200);
      return http.Response('', 307, headers: {'Location': 'https://foreign.invalid'});
    }

    expect(await mock(api.googleClientId, handle), isEmpty);
    expect(await mock(api.callNurse, handle), 23);
    await expectLater(mock(api.notices, handle), rejected);
    expect(requests.first.headers.containsKey('Authorization'), isFalse);
    expect(requests.last.headers['Authorization'], 'Bearer $jwt');
    expect(requests.every((r) => !r.followRedirects && r.url.origin == api.base), isTrue);
  });

  test('늦게 도착한 로그인 응답이 새 로그인 또는 로그아웃을 무효화하지 않는다', () async {
    final first = Completer<http.Response>();
    final pending = mock(() => api.googleLogin('previous'), (_) => first.future);
    final check = expectLater(pending, rejected);
    await mock(() => api.googleLogin('next'), (_) async => reply(token(id: 8), id: 8));
    first.complete(reply(token()));
    await check;
    expect(api.patientId, 8);
    expect(jsonDecode(secure.values.single)['pid'], 8);
    await api.logout();
    final late = Completer<http.Response>();
    final afterLogout = expectLater(mock(() => api.googleLogin('late'), (_) => late.future), rejected);
    await api.logout();
    late.complete(reply(token()));
    await afterLogout;
    expect(api.token, isNull);
    expect(secure, isEmpty);
  });

  test('보안 저장소에 쓸 수 없으면 평문으로 대체하지 않는다', () async {
    FlutterSecureStorage.setMockInitialValues(Map.unmodifiable(<String, String>{}));
    await expectLater(login(api, token()), rejected);
    expect(api.token, isNull);
    expect(prefs.getKeys(), isEmpty);
  });

  test('보안 저장소에서 삭제가 실패해도 다음 실행에 세션을 복원하지 않는다', () async {
    await login(api, token());
    FlutterSecureStorage.setMockInitialValues(Map.unmodifiable(secure));
    await api.logout();
    FlutterSecureStorage.setMockInitialValues(secure);
    final restart = Api();
    await restart.load();
    expect(restart.token, isNull);
    expect(secure, isEmpty);
  });
}

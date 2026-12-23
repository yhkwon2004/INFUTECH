import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:medipole/data/api.dart';
import 'package:medipole/data/app_state.dart';
import 'package:medipole/data/models.dart';

PatientStatus _snapshot({int id = 7, int minute = 0}) => PatientStatus.fromJson({
  'patient': {'id': id},
  'color': 'GREEN',
  'serverTime': DateTime.utc(2026, 1, 2, 10, minute).toIso8601String(),
});

Notice _call(String status, {int id = 42}) => Notice.fromJson({
  'id': id,
  'type': 'NURSE_CALL',
  'message': '간호사를 호출했어요',
  'createdAt': '2026-01-02T10:00:00Z',
  'status': status,
});

class _FakeApi extends Api {
  int? userId = 7;
  int logouts = 0;
  Future<PatientStatus> Function() readStatus = () async => _snapshot();
  Future<List<Notice>> Function() readNotices = () async => [];
  Future<int> Function() sendCall = () async => 42;
  Future<String?> Function() readEmail = () async => null;

  @override
  String? get token => userId == null ? null : 'test';
  @override
  int? get patientId => userId;
  @override
  Future<PatientStatus> status() => readStatus();
  @override
  Future<List<Notice>> notices() => readNotices();
  @override
  Future<int> callNurse() => sendCall();
  @override
  Future<String?> linkedGoogleEmail() => readEmail();
  @override
  Future<void> logout() async {
    userId = null;
    logouts++;
  }
}

void main() {
  late _FakeApi api;
  late AppState state;
  setUp(() {
    api = _FakeApi();
    state = AppState(api: api);
  });
  tearDown(() => state.dispose());

  test('이전 요청이 나중에 도착해도 최신 상태와 호출 확인이 유지된다', () async {
    final status = Completer<PatientStatus>();
    final notices = Completer<List<Notice>>();
    api.readStatus = () => status.future;
    api.readNotices = () => notices.future;
    final first = state.refresh();

    final latest = _snapshot(minute: 2);
    api.readStatus = () async => latest;
    api.readNotices = () async => [_call('ACKED')];
    await state.refresh();
    status.complete(_snapshot(minute: 1));
    notices.complete([_call('OPEN')]);
    await first;

    expect(state.status, same(latest));
    expect(state.notices.single.status, 'ACKED');
    expect(state.awaitingNurse, isFalse);
    expect(state.banner, isNull);
  });

  test('다른 환자나 더 이른 서버 시각의 데이터는 수신 시각을 갱신하지 않는다', () async {
    final latest = _snapshot(minute: 2);
    api.readStatus = () async => latest;
    await state.refresh();
    final received = state.lastReceived;
    for (final next in [_snapshot(id: 8, minute: 3), _snapshot(minute: 1)]) {
      api.readStatus = () async => next;
      await state.refresh();
      expect(state.status, same(latest));
      expect(state.lastReceived, same(received));
    }
  });

  test('상태와 알림은 각각 실패하고 복구할 수 있다', () async {
    api.readStatus = () async => throw ApiException(503, '오류');
    api.readNotices = () async => [_call('OPEN')];
    await state.refresh();
    expect(state.statusFailed, isTrue);
    expect(state.noticesLoaded, isTrue);
    expect(state.noticesFailed, isFalse);
    expect(state.awaitingNurse, isTrue);

    final status = _snapshot();
    api.readStatus = () async => status;
    api.readNotices = () async => throw TimeoutException('지연');
    await state.refresh();
    expect(state.statusFailed, isFalse);
    expect(state.status, same(status));
    expect(state.noticesFailed, isTrue);
    expect(state.notices.single.status, 'OPEN');

    api.readNotices = () async => [_call('ACKED')];
    await state.refresh(includeStatus: false);
    expect(state.noticesFailed, isFalse);
    expect(state.awaitingNurse, isFalse);
    expect(state.banner, contains('확인'));
  });

  testWidgets('상태를 받은 뒤 30초가 지나면 알림만 갱신돼도 측정값을 만료 처리한다', (tester) async {
    await state.refresh();
    await tester.pump(const Duration(seconds: 29));
    expect(state.statusFailed, isFalse);
    await state.refresh(includeStatus: false);
    await tester.pump(const Duration(seconds: 1));
    expect(state.statusFailed, isTrue);
    await state.refresh();
    expect(state.statusFailed, isFalse);
    await state.logout();
    await tester.pump(const Duration(seconds: 30));
    expect(state.statusFailed, isFalse);
  });

  for (final endpoint in ['상태', '알림', '호출']) {
    test('$endpoint 요청에 401이 오면 환자 데이터와 호출 상태를 지운다', () async {
      api.readNotices = () async => [_call('OPEN')];
      await state.refresh();
      final expired = ApiException(401, '세션 만료');
      if (endpoint == '호출') {
        api.sendCall = () async => throw expired;
        await expectLater(state.callNurse(), throwsA(same(expired)));
      } else {
        if (endpoint == '상태') {
          api.readStatus = () async => throw expired;
        } else {
          api.readNotices = () async => throw expired;
        }
        await state.refresh();
      }
      expect(api.logouts, 1);
      expect(state.loggedIn, isFalse);
      expect(state.status, isNull);
      expect(state.lastReceived, isNull);
      expect(state.notices, isEmpty);
      expect(state.noticesLoaded, isFalse);
      expect(state.awaitingNurse, isFalse);
      expect(state.banner, isNull);
    });
  }

  test('로그아웃 이전의 응답과 401은 다음 계정에 영향을 주지 않는다', () async {
    final status = Completer<PatientStatus>();
    final notices = Completer<List<Notice>>();
    final call = Completer<int>();
    final email = Completer<String?>();
    api.readStatus = () => status.future;
    api.readNotices = () => notices.future;
    api.sendCall = () => call.future;
    api.readEmail = () => email.future;
    final pending = Future.wait([state.refresh(), state.callNurse(), state.loadGoogleLink()]);

    await state.logout();
    api.userId = 8;
    status.completeError(ApiException(401, '이전 세션 만료'));
    notices.complete([_call('OPEN')]);
    call.complete(42);
    email.complete('previous@example.invalid');
    await pending;

    expect(state.loggedIn, isTrue);
    expect(api.logouts, 1);
    expect(state.googleEmail, isNull);
    expect(state.awaitingNurse, isFalse);
    expect(state.notices, isEmpty);
    expect(state.noticesLoaded, isFalse);
  });

  test('호출 접수 뒤 알림 조회가 실패해도 해당 호출의 확인을 기다린다', () async {
    final notices = Completer<List<Notice>>();
    api.readNotices = () => notices.future;
    await state.callNurse();
    expect(state.awaitingNurse, isTrue);
    notices.completeError(ApiException(503, '조회 실패'));
    await pumpEventQueue();
    expect(state.noticesFailed, isTrue);
    expect(state.awaitingNurse, isTrue);

    api.readNotices = () async => [_call('ACKED', id: 41)];
    await state.refresh(includeStatus: false);
    expect(state.awaitingNurse, isTrue);
    expect(state.banner, isNull);
    api.readNotices = () async => [_call('ACKED')];
    await state.refresh(includeStatus: false);
    expect(state.awaitingNurse, isFalse);
    expect(state.banner, contains('확인'));
    state.dismissBanner();
    await state.refresh(includeStatus: false);
    expect(state.banner, isNull);
  });

  test('호출이 자동 종료되면 간호사 확인으로 표시하지 않는다', () async {
    api.readNotices = () async => [_call('OPEN')];
    await state.refresh(includeStatus: false);
    expect(state.awaitingNurse, isTrue);
    api.readNotices = () async => [_call('RESOLVED')];
    await state.refresh(includeStatus: false);
    expect(state.awaitingNurse, isFalse);
    expect(state.banner, isNull);
  });

  test('호출 자체가 실패하면 접수된 것처럼 표시하지 않는다', () async {
    api.sendCall = () async => throw ApiException(409, '침상 미배정');
    await expectLater(state.callNurse(), throwsA(isA<ApiException>()));
    expect(state.loggedIn, isTrue);
    expect(state.awaitingNurse, isFalse);
    expect(state.banner, isNull);
  });

  test('호출 도중 인증이 만료되면 재로그인 화면에 병실 호출벨 안내가 남는다', () async {
    api.sendCall = () async => throw ApiException(401, '만료');
    await expectLater(state.callNurse(), throwsA(isA<ApiException>()));
    expect(state.loggedIn, isFalse);
    expect(state.callInterrupted, isTrue);
    expect(state.awaitingNurse, isFalse);
  });
}

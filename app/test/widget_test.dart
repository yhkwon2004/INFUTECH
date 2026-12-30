import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';
import 'package:medipole/core/colors.dart';
import 'package:medipole/data/models.dart';
import 'package:medipole/main.dart';
import 'package:medipole/ui/screens/home_screen.dart';
import 'package:medipole/ui/screens/login_screen.dart';
import 'package:medipole/ui/widgets/call_nurse_button.dart';
import 'package:medipole/ui/widgets/infusion_pouch.dart';
import 'package:medipole/ui/widgets/status_card.dart';

final now = DateTime.utc(2026, 4, 12, 7);

Map<String, dynamic> bag(
  int ch, {
  String status = 'RUNNING',
  String color = 'GREEN',
  String phase = 'MONITOR',
  String fsm = 'MONITOR',
  int? minutes,
  num? pct = 50,
}) => {
  'id': ch,
  'channel': ch,
  'status': status,
  'phase': phase,
  'fsm': fsm,
  'drugName': '수액 $ch',
  'volumeMl': 500,
  'remainingPct': pct,
  'remainingMl': pct == null || pct < 0 ? null : pct * 5,
  'color': color,
  'rxRateMlh': 62.5,
  'flowMlh': 60,
  if (minutes != null) 'etaAt': now.add(Duration(minutes: minutes)).toIso8601String(),
};

PatientStatus snapshot(List<Map<String, dynamic>> bags, {bool online = true}) => PatientStatus.fromJson({
  'patient': {'id': 1, 'name': '가상환자', 'bedLabel': '301A-1', 'nurseName': '담당자'},
  'deviceOnline': online,
  'serverTime': now.toIso8601String(),
  'infusions': bags,
});

void main() {
  setUpAll(() => initializeDateFormatting('ko_KR'));

  test('구버전 서버에서도 호출과 소진 알림에 방문을 약속하지 않는다', () {
    final s = PatientStatus.fromJson({
      'patient': {'id': 1},
      'friendlyText': '간호사가 곧 방문합니다',
      'color': 'ORANGE',
      'deviceOnline': true,
      'infusions': [bag(1, color: 'ORANGE', pct: 20)],
    });
    expect(s.caution, contains('얼마 남지'));
    for (final type in ['NURSE_CALL', 'EMPTY', 'OCCLUSION', 'FREE_FLOW']) {
      final notice = Notice.fromJson({
        'id': 1,
        'type': type,
        'createdAt': now.toIso8601String(),
        'message': '간호사가 곧 옵니다',
        'status': 'OPEN',
      });
      expect(notice.message, isNot(contains('곧')));
    }
  });

  test('대표 수액은 응급과 주의를 먼저 표시하고 그 다음 유효한 종료 예상을 비교한다', () {
    final ordered = [bag(1, minutes: 23, pct: 40), bag(2, minutes: 11, pct: 60)];
    expect(snapshot(ordered).main?.channel, 2);
    ordered.add(bag(3, minutes: 28, color: 'ORANGE', pct: 20));
    expect(snapshot(ordered).main?.channel, 3);
    ordered.add(bag(4, fsm: 'ALARM', color: 'RED'));
    expect(snapshot(ordered).main?.channel, 4);
    expect(snapshot(ordered, online: false).main?.channel, 4);
  });

  test('미측정, 일시중지, 처방, 완료가 진행 중인 수액을 가리지 않는다', () {
    final s = snapshot([
      bag(1, pct: -1),
      bag(2, status: 'PAUSED', pct: 1),
      bag(3, status: 'PRESCRIBED'),
      bag(4),
      bag(5, status: 'COMPLETED', pct: 0),
    ]);
    expect(s.active.length, 4);
    expect(s.main?.channel, 4);
    expect(snapshot([bag(4), bag(1)]).main?.channel, 1);
    expect(snapshot([bag(1, status: 'PAUSED')]).main, isNull);
    expect(snapshot([bag(1)], online: false).main, isNull);
  });

  test('유속 불확실, 시간 경과, 주입 정지, 잔량 없음은 종료 예상을 숨긴다', () {
    for (final data in [
      bag(1, minutes: -1),
      bag(1, minutes: 0),
      bag(1, minutes: 2, pct: -1),
      bag(1, minutes: 2, pct: null),
      bag(1, minutes: 2, pct: 0),
      bag(1, minutes: 2, status: 'PAUSED'),
      bag(1, minutes: 2, phase: 'IDLE'),
      for (final fsm in ['SUSPECT', 'ALARM', 'RECOVER']) bag(1, minutes: 2, fsm: fsm),
      {...bag(1, minutes: 2), 'flowMlh': 0},
      {...bag(1, minutes: 2), 'label': 'OCCLUSION'},
    ]) {
      expect(Infusion.fromJson(data).estimateAt(now), isNull);
    }
    final local = DateTime(2026, 1, 1, 23);
    expect(friendlyEta(local.add(const Duration(hours: 2)), local), contains('내일'));
    expect(friendlyEta(local.add(const Duration(seconds: 59)), local), '1분 이내');
  });

  testWidgets('미측정은 빈 상태이고 실제 0%는 그대로 표시한다', (tester) async {
    for (final pct in [-1, 0]) {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatusCard(
              inf: Infusion.fromJson(bag(1, pct: pct, color: pct == 0 ? 'RED' : 'GRAY')),
              online: true,

              now: now,
            ),
          ),
        ),
      );
      expect(find.textContaining('-1%'), findsNothing);
      expect(find.text('잔량 0%'), pct == 0 ? findsOneWidget : findsNothing);
      expect(find.text('간호사 확인 필요'), pct == 0 ? findsOneWidget : findsNothing);
    }
  });

  testWidgets('대표 잔량 게이지와 수액백은 측정값에 맞춰 갱신되고 연결 해제 시 숨겨진다', (tester) async {
    Future<void> render(num pct, bool online) => tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatusCard(
            inf: Infusion.fromJson(bag(1, pct: pct)),
            online: online,
            now: now,
            featured: true,
          ),
        ),
      ),
    );
    for (final pct in [100, 72.5, 0]) {
      await render(pct, true);
      expect(tester.widget<InfusionPouch>(find.byType(InfusionPouch)).percent, pct);
      expect(tester.widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator)).value, pct / 100);
    }
    await render(70, false);
    expect(find.byType(InfusionPouch), findsNothing);
    expect(find.byType(LinearProgressIndicator), findsNothing);
    expect(find.text('폴대 연결 끊김'), findsOneWidget);
  });

  testWidgets('수액백 내부만 단계별 색을 적용하고 잔량과 경보를 구분한다', (tester) async {
    for (final featured in [true, false]) {
      CustomPainter? prior;
      for (final (pct, color, fsm, fluid) in [
        (68, 'GREEN', 'MONITOR', AppColors.primary),
        (68, 'GREEN', 'ALARM', AppColors.critical),
        (25, 'ORANGE', 'MONITOR', AppColors.warning),
        (8, 'RED', 'MONITOR', AppColors.critical),
        (0, 'RED', 'MONITOR', AppColors.critical),
        (8, 'GRAY', 'MONITOR', AppColors.offline),
      ]) {
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: StatusCard(
                inf: Infusion.fromJson(bag(1, pct: pct, color: color, fsm: fsm)),
                online: true,
                now: now,
                featured: featured,
              ),
            ),
          ),
        );
        final view = find.byType(InfusionPouch);
        final pouch = tester.widget<InfusionPouch>(view);
        expect(pouch.percent, pct);
        expect(pouch.liquidColor, fluid);
        expect(pouch.onDark, featured);
        final painter = tester
            .widget<CustomPaint>(find.descendant(of: view, matching: find.byType(CustomPaint)))
            .painter!;
        if (prior != null) expect(painter.shouldRepaint(prior), isTrue);
        prior = painter;
        expect(
          tester.widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator)).color,
          featured ? AppColors.soft : AppColors.navy,
        );
        expect(tester.widget<Icon>(find.byType(Icon)).color, featured ? Colors.white : AppColors.navy);
        expect(tester.widget<Card>(find.byType(Card)).color, featured ? AppColors.navy : Colors.white);
      }
    }
  });

  test('연락처에서 복사한 휴대폰 번호를 국내 번호로 정규화한다', () {
    for (final phone in [
      '01012345678',
      '010-1234-5678',
      '010 1234 5678',
      '+82 10 1234 5678',
      '+82 (0)10-1234-5678',
    ]) {
      expect(domesticPhone(phone), '01012345678');
    }
    expect(domesticPhone('+82-11-123-4567'), '0111234567');
    for (final phone in [
      '',
      '+1 01012345678',
      '+82',
      '01012A345678',
      '01012345678,01012345678',
      '010123456789',
    ]) {
      expect(domesticPhone(phone), isNull);
    }
  });

  testWidgets('INFUTECH 전화번호 자동 완성 후 다음 키로 PIN에 이동하고 오류를 바로 수정할 수 있다', (tester) async {
    appState.ready = true;
    await tester.pumpWidget(const MediPoleApp());
    await tester.pumpAndSettle();
    expect(find.text('INFUTECH'), findsOneWidget);
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.first, '+82 10 1234 5678');
    await tester.testTextInput.receiveAction(TextInputAction.next);
    await tester.pumpAndSettle();
    final inputs = tester.widgetList<EditableText>(find.byType(EditableText)).toList();
    expect(inputs.first.autofillHints, contains(AutofillHints.telephoneNumber));
    expect(inputs.last.autofillHints, contains(AutofillHints.password));
    expect(inputs.last.focusNode.hasFocus, isTrue);
    expect(inputs.last.obscureText, isTrue);
    await tester.enterText(fields.last, '42');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pumpAndSettle();
    expect(find.textContaining('10~11자리'), findsNothing);
    expect(find.text('PIN 숫자 6자리를 입력해 주세요.'), findsOneWidget);
    await tester.enterText(fields.last, '345678');
    await tester.pumpAndSettle();
    expect(find.text('PIN 숫자 6자리를 입력해 주세요.'), findsNothing);
  });

  testWidgets('로그인 값은 비어 있고 잘못된 번호와 짧은 PIN은 전송하지 않는다', (tester) async {
    appState.ready = true;
    await tester.pumpWidget(const MediPoleApp());
    await tester.pumpAndSettle();
    final inputs = tester.widgetList<TextFormField>(find.byType(TextFormField)).toList();
    expect(inputs[0].controller!.text, isEmpty);
    expect(inputs[1].controller!.text, isEmpty);
    await tester.enterText(find.byType(TextFormField).at(1), '12a');
    await tester.ensureVisible(find.text('로그인'));
    await tester.tap(find.text('로그인'));
    await tester.pumpAndSettle();
    expect(find.textContaining('10~11자리'), findsOneWidget);
    expect(find.text('PIN 숫자 6자리를 입력해 주세요.'), findsOneWidget);
    expect(inputs[1].controller!.text, '12');
  });

  testWidgets('호출을 취소하면 전송하지 않고 중복 전송과 네트워크 실패를 처리한다', (tester) async {
    int calls = 0;
    final request = Completer<void>();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: CallNurseButton(
            onCall: () {
              calls++;
              return request.future;
            },
          ),
        ),
      ),
    );
    await tester.tap(find.text('간호사 호출'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('취소'));
    await tester.pumpAndSettle();
    expect(calls, 0);
    await tester.tap(find.text('간호사 호출'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('호출하기'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.tap(find.text('전송 중'));
    expect(calls, 1);
    request.completeError(Exception('private error'));
    await tester.pumpAndSettle();
    expect(find.textContaining('병실 호출벨'), findsOneWidget);
    expect(find.textContaining('private error'), findsNothing);
    expect(find.text('간호사 호출'), findsOneWidget);
  });

  testWidgets('작은 화면, 큰 글자에서도 호출 버튼과 긴 약품명이 표시된다', (tester) async {
    tester.view.physicalSize = const Size(320, 600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    appState.status = snapshot([
      {...bag(1, minutes: 10), 'drugName': '긴 약품 이름이 들어가는 시험용 처방'},
      bag(2, status: 'PAUSED'),
    ]);
    appState.noticesLoaded = true;
    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(size: Size(320, 600), textScaler: TextScaler.linear(2)),
          child: const HomeScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('간호사 호출').hitTestable(), findsOneWidget);
    expect(find.textContaining('긴 약품'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.tap(find.text('간호사 호출'));
    await tester.pumpAndSettle();
    expect(find.text('호출하기'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}

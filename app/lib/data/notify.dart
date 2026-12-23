import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// 앱이 실행 중일 때만 동작하는 선택적 기기 알림. 권한은 사용자가 켤 때 요청한다.
class Notify {
  Notify._();
  static final instance = Notify._();
  final _plugin = FlutterLocalNotificationsPlugin();
  static const _key = 'medipole.notifications';
  bool _ready = false, enabled = false;
  int _id = 0;

  bool get supported =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.android || defaultTargetPlatform == TargetPlatform.iOS);

  Future<void> init() async {
    if (!supported || _ready) return;
    try {
      _ready =
          await _plugin.initialize(
            settings: const InitializationSettings(
              android: AndroidInitializationSettings('ic_stat_medipole'),
              iOS: DarwinInitializationSettings(
                requestAlertPermission: false,
                requestBadgePermission: false,
                requestSoundPermission: false,
              ),
            ),
          ) ??
          false;
      if (_ready) await check();
    } catch (_) {
      debugPrint('휴대폰 알림을 초기화할 수 없습니다.');
    }
  }

  Future<void> check() async {
    if (!_ready) return;
    final prefs = await SharedPreferences.getInstance();
    final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    final ios = _plugin.resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>();
    final granted =
        await android?.areNotificationsEnabled() ?? (await ios?.checkPermissions())?.isEnabled ?? false;
    enabled = granted && (prefs.getBool(_key) ?? false);
  }

  Future<bool> setEnabled(bool value) async {
    try {
      if (!_ready) await init();
      if (!_ready) return false;
      if (value) {
        final android = _plugin
            .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
        final ios = _plugin.resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>();
        final granted =
            await android?.requestNotificationsPermission() ??
            await ios?.requestPermissions(alert: true, sound: true) ??
            false;
        if (!granted) return false;
      }
      final prefs = await SharedPreferences.getInstance();
      if (!await prefs.setBool(_key, value)) return false;
      enabled = value;
      if (!enabled) await clear();
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> clear() async {
    if (!_ready) return;
    try {
      await _plugin.cancelAll();
    } catch (_) {
      debugPrint('이전 휴대폰 알림을 지울 수 없습니다.');
    }
  }

  Future<void> show(String title, String body, {bool urgent = false}) async {
    if (!_ready || !enabled) return;
    try {
      await _plugin.show(
        id: _id++ % 1000,
        title: title,
        body: body,
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(
            urgent ? 'medipole_urgent' : 'medipole_status',
            urgent ? '긴급 수액 알림' : '수액 상태 알림',
            channelDescription: '내 수액 상태 변화와 간호사 응답',
            visibility: NotificationVisibility.secret,
            importance: urgent ? Importance.max : Importance.defaultImportance,
            priority: urgent ? Priority.high : Priority.defaultPriority,
          ),
          iOS: const DarwinNotificationDetails(),
        ),
      );
    } catch (_) {
      debugPrint('휴대폰 알림을 표시할 수 없습니다.');
    }
  }
}

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// 휴대폰 알림: 수액 상태가 바뀌거나(이상 · 교체 임박 · 회복) 간호사가 호출을 확인하면 알려 준다.
/// 앱이 켜져 있거나 백그라운드에 살아 있는 동안 동작한다.
class Notify {
  Notify._();
  static final instance = Notify._();
  final _plugin = FlutterLocalNotificationsPlugin();
  bool _ready = false;
  int _id = 0;

  Future<void> init() async {
    if (kIsWeb || _ready) return;
    try {
      await _plugin.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('@mipmap/ic_launcher'),
          iOS: DarwinInitializationSettings(),
        ),
      );
      await _plugin
          .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
          ?.requestNotificationsPermission(); // Android 13+ 알림 권한
      _ready = true;
    } catch (e) {
      debugPrint('알림 초기화 실패: $e');
    }
  }

  Future<void> show(String title, String body, {bool urgent = false}) async {
    if (!_ready) return;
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
            importance: urgent ? Importance.max : Importance.defaultImportance,
            priority: urgent ? Priority.high : Priority.defaultPriority,
          ),
          iOS: const DarwinNotificationDetails(),
        ),
      );
    } catch (e) {
      debugPrint('알림 표시 실패: $e');
    }
  }
}

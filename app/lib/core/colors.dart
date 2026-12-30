import 'package:flutter/material.dart';

/// INFUTECH 환자 · 보호자 앱 색 (기존 앱 디자인 유지)
class AppColors {
  AppColors._();
  static const primary = Color(0xFF1E88E5);
  static const gradientStart = Color(0xFF4DD0E1);
  static const gradientEnd = Color(0xFF26C6DA);
  static const normal = Color(0xFF4CAF50);
  static const warning = Color(0xFFFFA726);
  static const critical = Color(0xFFE53935);
  static const offline = Color(0xFF9E9E9E);
  static const bg = Color(0xFFF5F7FA);
  static const text = Color(0xFF263238);
  static const sub = Color(0xFF78909C);

  /// 서버 색 코드 → 앱 색
  static Color of(String c) => switch (c) {
        'GREEN' => normal,
        'ORANGE' => warning,
        'RED' => critical,
        _ => offline,
      };
}

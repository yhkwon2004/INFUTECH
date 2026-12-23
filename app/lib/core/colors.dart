import 'package:material_ui/material_ui.dart';

/// 공통 색상은 docs/DESIGN.md와 일치시킨다.
abstract final class AppColors {
  static const primary = Color(0xFF2563EB);
  static const soft = Color(0xFFEEF3FE);
  static const navy = Color(0xFF0F1B33);
  static const normal = Color(0xFF16A34A);
  static const normalSoft = Color(0xFFEDF7F0);
  static const warning = Color(0xFFD97706);
  static const warningSoft = Color(0xFFFDF5E7);
  static const critical = Color(0xFFDC2626);
  static const criticalSoft = Color(0xFFFDEFEF);
  static const offline = Color(0xFF9CA3AF);
  static const bg = Color(0xFFF7F8FA);
  static const text = Color(0xFF111827);
  static const sub = Color(0xFF6B7280);
  static const line = Color(0xFFE5E7EB);

  static Color of(String c) => switch (c) {
    'GREEN' => normal,
    'ORANGE' => warning,
    'RED' => critical,
    _ => offline,
  };
}

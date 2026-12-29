import 'package:material_ui/material_ui.dart';

import '../../core/colors.dart';

/// 측정된 액체에만 상태를 표시한다. 백의 윤곽과 포트는 카드 배경에 맞게 고정한다.
class InfusionPouch extends StatelessWidget {
  final double percent;
  final Color liquidColor;
  final bool onDark, compact;
  const InfusionPouch({
    super.key,
    required this.percent,
    required this.liquidColor,
    required this.onDark,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(
      size: compact ? const Size(48, 72) : const Size(80, 120),
      painter: _PouchPainter(percent / 100, liquidColor, onDark),
    ),
  );
}

class _PouchPainter extends CustomPainter {
  final double level;
  final Color liquidColor;
  final bool onDark;
  const _PouchPainter(this.level, this.liquidColor, this.onDark);

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 80, size.height / 120);
    final edge = onDark ? AppColors.soft : AppColors.sub;
    final rim = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..color = edge.withValues(alpha: .8);
    final film = Paint()
      ..shader = LinearGradient(
        colors: onDark
            ? const [Colors.white24, Colors.white10, Colors.white12, Colors.white24]
            : const [AppColors.line, AppColors.bg, Colors.white, AppColors.line],
        stops: [0, .18, .85, 1],
      ).createShader(const Rect.fromLTWH(5, 0, 70, 105));
    final pouch = Path()
      ..moveTo(27, 2)
      ..lineTo(53, 2)
      ..quadraticBezierTo(56, 2, 59, 7)
      ..lineTo(69, 18)
      ..quadraticBezierTo(72, 21, 72, 29)
      ..quadraticBezierTo(76, 59, 72, 90)
      ..quadraticBezierTo(71, 99, 64, 101)
      ..quadraticBezierTo(40, 105, 16, 101)
      ..quadraticBezierTo(9, 99, 8, 90)
      ..quadraticBezierTo(4, 59, 8, 29)
      ..quadraticBezierTo(8, 21, 11, 18)
      ..lineTo(21, 7)
      ..quadraticBezierTo(24, 2, 27, 2)
      ..close()
      ..addRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(32, 6, 16, 4), const Radius.circular(2)))
      ..fillType = PathFillType.evenOdd;
    canvas.drawPath(pouch, film);
    canvas.drawPath(pouch, rim);

    final chamber = Path()
      ..moveTo(23, 15)
      ..lineTo(57, 15)
      ..quadraticBezierTo(67, 18, 68, 27)
      ..quadraticBezierTo(72, 59, 68, 90)
      ..quadraticBezierTo(67, 96, 61, 97)
      ..quadraticBezierTo(40, 100, 19, 97)
      ..quadraticBezierTo(13, 96, 12, 90)
      ..quadraticBezierTo(8, 59, 12, 27)
      ..quadraticBezierTo(13, 18, 23, 15)
      ..close();
    canvas.drawPath(chamber, rim..color = edge.withValues(alpha: .54));
    canvas.save();
    canvas.clipPath(chamber);
    final surface = 98.5 - level * 83.5;
    if (level > 0) {
      final liquid = Rect.fromLTRB(8, surface, 72, 100);
      canvas.drawRect(
        liquid,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color.lerp(liquidColor, Colors.white, .38)!, liquidColor],
          ).createShader(liquid),
      );
      canvas.drawLine(Offset(8, surface), Offset(72, surface), rim..color = Colors.white);
    }
    canvas.drawPath(
      Path()
        ..moveTo(16, 28)
        ..quadraticBezierTo(12, 61, 16, 89),
      rim
        ..color = Colors.white24
        ..strokeWidth = 3,
    );
    for (var i = 1; i < 10; i++) {
      final y = 98.5 - 8.35 * i;
      canvas.drawLine(
        Offset(i.isEven ? 51 : 56, y),
        Offset(62, y),
        rim
          ..color = onDark || y >= surface ? Colors.white : edge
          ..strokeWidth = 1,
      );
    }
    canvas.restore();
    for (final x in [30.0, 50.0]) {
      final stem = Rect.fromLTWH(x - 3, 103, 6, x == 30 ? 10 : 7);
      canvas.drawRect(stem, film);
      canvas.drawRect(stem, rim..color = edge);
      final cap = RRect.fromRectAndRadius(Rect.fromLTWH(x - 5, stem.bottom, 10, 4), const Radius.circular(1));
      canvas.drawRRect(cap, Paint()..color = edge);
    }
  }

  @override
  bool shouldRepaint(_PouchPainter oldDelegate) =>
      level != oldDelegate.level || liquidColor != oldDelegate.liquidColor || onDark != oldDelegate.onDark;
}

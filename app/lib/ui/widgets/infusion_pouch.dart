import 'package:material_ui/material_ui.dart';

import '../../core/colors.dart';

/// 잔량을 측정한 대표 채널에만 표시한다. 상태색은 상태 문구 옆에서만 사용한다.
class InfusionPouch extends StatelessWidget {
  final double percent;
  const InfusionPouch({super.key, required this.percent});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(size: const Size(80, 120), painter: _PouchPainter(percent / 100)),
  );
}

class _PouchPainter extends CustomPainter {
  final double level;
  const _PouchPainter(this.level);

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 80, size.height / 120);
    final rim = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..color = AppColors.soft.withValues(alpha: .8);
    final film = Paint()
      ..shader = const LinearGradient(
        colors: [Colors.white24, Colors.white10, Colors.white12, Colors.white24],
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
    canvas.drawPath(chamber, rim..color = Colors.white54);
    canvas.save();
    canvas.clipPath(chamber);
    if (level > 0) {
      final y = 98.5 - level * 83.5;
      final liquid = Rect.fromLTRB(8, y, 72, 100);
      canvas.drawRect(
        liquid,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              Color.lerp(AppColors.primary, AppColors.soft, .7)!,
              Color.lerp(AppColors.primary, AppColors.soft, .44)!,
            ],
          ).createShader(liquid),
      );
      canvas.drawLine(Offset(8, y), Offset(72, y), rim..color = Colors.white);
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
          ..color = Colors.white
          ..strokeWidth = 1,
      );
    }
    canvas.restore();
    for (final x in [30.0, 50.0]) {
      final stem = Rect.fromLTWH(x - 3, 103, 6, x == 30 ? 10 : 7);
      canvas.drawRect(stem, film);
      canvas.drawRect(stem, rim..color = Colors.white70);
      final cap = RRect.fromRectAndRadius(Rect.fromLTWH(x - 5, stem.bottom, 10, 4), const Radius.circular(1));
      canvas.drawRRect(cap, Paint()..color = AppColors.soft);
    }
  }

  @override
  bool shouldRepaint(_PouchPainter oldDelegate) => level != oldDelegate.level;
}

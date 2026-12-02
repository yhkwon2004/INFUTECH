import 'package:flutter/material.dart';
import '../../core/colors.dart';
import '../../data/models.dart';

/// 터콰이즈 그라디언트 헤더: 이름 | 침상, 남은 수액량(mL) 큰 숫자, 상태 알약
class FriendlyHeader extends StatelessWidget {
  final PatientStatus? s;
  final bool live;
  final VoidCallback onLogout, onText, onAccount;
  const FriendlyHeader({super.key, required this.s, required this.live, required this.onLogout, required this.onText, required this.onAccount});

  @override
  Widget build(BuildContext context) {
    final main = s?.main;
    final remaining = main?.remainingMl?.round();
    final pillColor = AppColors.of(s?.color ?? 'GRAY');
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
            begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [AppColors.gradientStart, AppColors.gradientEnd]),
        borderRadius: BorderRadius.only(bottomLeft: Radius.circular(32), bottomRight: Radius.circular(32)),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 6, 8, 24),
          child: Column(children: [
            Row(children: [
              Expanded(
                child: Text(s == null ? '' : '${s!.name} | ${s!.bedLabel}',
                    style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w600)),
              ),
              Tooltip(
                message: live ? '실시간 연결됨' : '연결 중…',
                child: Icon(live ? Icons.wifi_rounded : Icons.wifi_off_rounded, color: Colors.white, size: 20),
              ),
              IconButton(onPressed: onText, icon: const Icon(Icons.text_increase_rounded), color: Colors.white, tooltip: '글자 크기'),
              IconButton(onPressed: onAccount, icon: const Icon(Icons.account_circle_rounded), color: Colors.white, tooltip: '내 계정'),
              IconButton(onPressed: onLogout, icon: const Icon(Icons.logout_rounded), color: Colors.white, tooltip: '로그아웃'),
            ]),
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: .22), shape: BoxShape.circle),
              child: const Icon(Icons.water_drop_rounded, size: 34, color: Colors.white),
            ),
            const SizedBox(height: 8),
            Text(remaining == null ? '—' : '$remaining',
                style: const TextStyle(fontSize: 56, fontWeight: FontWeight.w800, color: Colors.white, height: 1.05)),
            Text(main == null ? '진행 중인 수액 없음' : 'mL 남았어요',
                style: const TextStyle(fontSize: 16, color: Colors.white, fontWeight: FontWeight.w500)),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 9),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(30)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Container(width: 10, height: 10, decoration: BoxDecoration(color: pillColor, shape: BoxShape.circle)),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(s?.friendlyText ?? '불러오는 중…',
                      style: TextStyle(color: pillColor == AppColors.offline ? AppColors.text : pillColor, fontSize: 16, fontWeight: FontWeight.w700)),
                ),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

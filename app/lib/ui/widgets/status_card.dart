import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';

import '../../core/colors.dart';
import '../../data/models.dart';
import 'infusion_pouch.dart';

String friendlyEta(DateTime eta, DateTime now) {
  final left = eta.difference(now);
  if (left <= Duration.zero) return '다시 계산 중';
  if (left.inMinutes < 1) return '1분 이내';
  if (left.inMinutes < 60) return '약 ${(left.inSeconds / 60).ceil()}분 후';
  final local = eta.toLocal();
  final day = DateUtils.isSameDay(local, now.toLocal())
      ? ''
      : DateUtils.isSameDay(local, DateUtils.addDaysToDate(now.toLocal(), 1))
      ? '내일 '
      : DateFormat('M월 d일 ').format(local);
  return '$day${DateFormat('a h:mm', 'ko_KR').format(local)}';
}

String friendlyPhase(Infusion i, bool online) {
  if (i.urgent) return '간호사 확인 필요';
  if (i.status == 'PRESCRIBED') return '투여 준비 중';
  if (i.status == 'PAUSED') return '일시 중지';
  if (!online) return '폴대 연결 끊김';
  if (i.phase == 'IDLE') return '수액백 미감지';
  if (i.phase == 'CALIB' || i.phase == 'SETTLING') return '측정 준비 중';
  if (!i.measured) return '측정값 확인 중';
  if (i.checkingFlow || i.color == 'GRAY') return '흐름 확인 중';
  if (i.color == 'ORANGE') return i.remainingPct! < 30 ? '잔량 주의' : '속도 확인 필요';
  return '투여 중';
}

String _amount(double value) => NumberFormat('#,##0.#', 'ko_KR').format(value);

class StatusCard extends StatelessWidget {
  final Infusion inf;
  final bool online, featured;
  final DateTime now;
  const StatusCard({
    super.key,
    required this.inf,
    required this.online,
    required this.now,
    this.featured = false,
  });

  @override
  Widget build(BuildContext context) {
    final valid = online && inf.measured;
    final eta = valid ? inf.estimateAt(now) : null;
    // 이미 판정한 서버 채널 상태를 사용한다. 잔량이 많아도 경보가 우선한다.
    final liquid = inf.urgent
        ? AppColors.critical
        : switch (inf.color) {
            'ORANGE' => AppColors.warning,
            'GREEN' when !inf.checkingFlow => AppColors.primary,
            _ => AppColors.offline,
          };
    final marker = inf.urgent
        ? Icons.error_outline
        : !online
        ? Icons.cloud_off_outlined
        : inf.status == 'PAUSED'
        ? Icons.pause
        : inf.color == 'ORANGE'
        ? Icons.warning_amber_outlined
        : valid && liquid == AppColors.primary
        ? Icons.circle
        : Icons.sync;
    final pct = valid ? inf.remainingPct! : null;
    final phase = friendlyPhase(inf, online);
    final label = inf.drugName.isEmpty ? '수액' : inf.drugName;
    final ink = featured ? Colors.white : AppColors.navy;
    final sub = featured ? AppColors.line : AppColors.sub;
    final muted = TextStyle(color: sub, fontSize: 14);
    final value = TextStyle(
      color: ink,
      fontSize: 16,
      fontWeight: FontWeight.w600,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
    final compact = MediaQuery.textScalerOf(context).scale(16) > 21 || MediaQuery.sizeOf(context).width < 340;

    final pouch = pct == null
        ? null
        : InfusionPouch(percent: pct, liquidColor: liquid, onDark: featured, compact: compact);
    final summary = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(label, style: value),
        if (pct != null) ...[
          const SizedBox(height: 12),
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 8,
            runSpacing: 4,
            children: [
              Text(
                '${_amount(inf.remainingMl!)} mL',
                semanticsLabel: '남은 양 ${_amount(inf.remainingMl!)} 밀리리터',
                style: value.copyWith(fontSize: 28, fontWeight: FontWeight.w700, letterSpacing: -.5),
              ),
              Text(
                '잔량 ${_amount(pct)}%',
                style: muted.copyWith(color: ink, fontWeight: FontWeight.w600),
              ),
            ],
          ),
          const SizedBox(height: 8),
          ExcludeSemantics(
            child: LinearProgressIndicator(
              value: pct / 100,
              minHeight: 4,
              color: featured ? AppColors.soft : AppColors.navy,
              backgroundColor: featured ? Colors.white24 : AppColors.line,
              borderRadius: BorderRadius.zero,
              stopIndicatorRadius: 0,
              trackGap: 0,
            ),
          ),
        ],
        const SizedBox(height: 12),
        Wrap(
          spacing: 16,
          runSpacing: 4,
          children: [
            Text('총 용량  ${_amount(inf.volumeMl)} mL', style: muted),
            if (inf.rxRateMlh != null) Text('처방 속도  ${_amount(inf.rxRateMlh!)} mL/h', style: muted),
          ],
        ),
      ],
    );

    return Card(
      color: featured ? AppColors.navy : Colors.white,
      shape: featured ? RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)) : null,
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 12,
              runSpacing: 4,
              children: [
                Text('${inf.channel}번 채널', style: muted),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(marker, color: ink, size: marker == Icons.circle ? 8 : 16),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        phase,
                        style: muted.copyWith(color: ink, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (pouch != null)
              Row(
                children: [
                  Expanded(child: summary),
                  SizedBox(width: compact ? 8 : 16),
                  pouch,
                ],
              )
            else
              summary,
            if (valid) ...[
              Divider(height: 32, color: featured ? Colors.white24 : AppColors.line),
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 12,
                runSpacing: 4,
                children: [
                  Text('종료 예상', style: muted),
                  Text(eta == null ? '예상 시간 없음' : friendlyEta(eta, now), style: value),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

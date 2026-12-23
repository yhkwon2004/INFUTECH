import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';

import '../../core/colors.dart';
import '../../data/models.dart';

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
  final bool online;
  final DateTime now;
  const StatusCard({super.key, required this.inf, required this.online, required this.now});

  @override
  Widget build(BuildContext context) {
    final valid = online && inf.measured;
    final eta = valid ? inf.estimateAt(now) : null;
    final color = inf.urgent
        ? AppColors.critical
        : valid
        ? AppColors.of(inf.color)
        : AppColors.offline;
    final pct = valid ? inf.remainingPct! : null;
    final phase = friendlyPhase(inf, online);
    final tint = switch (color) {
      AppColors.normal => AppColors.normalSoft,
      AppColors.critical => AppColors.criticalSoft,
      AppColors.warning => AppColors.warningSoft,
      _ => AppColors.bg,
    };
    final label = inf.drugName.isEmpty ? '수액' : inf.drugName;
    final large = MediaQuery.textScalerOf(context).scale(16) > 21;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: double.infinity,
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 8,
                children: [
                  Text(
                    '${inf.channel}번 채널',
                    style: const TextStyle(fontWeight: FontWeight.w600, color: AppColors.primary),
                  ),
                  DecoratedBox(
                    decoration: BoxDecoration(color: tint, borderRadius: BorderRadius.circular(24)),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            inf.urgent
                                ? Icons.error_rounded
                                : inf.status == 'PAUSED'
                                ? Icons.pause_circle_filled
                                : Icons.circle,
                            color: color,
                            size: inf.urgent || inf.status == 'PAUSED' ? 16 : 8,
                          ),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(phase, style: const TextStyle(fontWeight: FontWeight.w600)),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            Text(label, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
            if (pct != null) ...[
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 12,
                  runSpacing: 8,
                  children: [
                    Text(
                      '${_amount(inf.remainingMl!)} mL',
                      semanticsLabel: '남은 양 ${_amount(inf.remainingMl!)} 밀리리터',
                      style: const TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w700,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                    Text('잔량 ${_amount(pct)}%', style: const TextStyle(fontWeight: FontWeight.w600)),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              ExcludeSemantics(
                child: LinearProgressIndicator(
                  value: pct / 100,
                  minHeight: 12,
                  color: color,
                  backgroundColor: AppColors.bg,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
            ],
            const SizedBox(height: 16),
            Wrap(
              spacing: 16,
              runSpacing: 4,
              children: [
                Text('총 용량  ${_amount(inf.volumeMl)} mL', style: const TextStyle(color: AppColors.sub)),
                if (inf.rxRateMlh != null)
                  Text(
                    '처방 속도  ${_amount(inf.rxRateMlh!)} mL/h',
                    style: const TextStyle(color: AppColors.sub),
                  ),
              ],
            ),
            if (valid) ...[
              const Divider(height: 32),
              Row(
                children: [
                  const Icon(Icons.schedule_rounded, size: 20, color: AppColors.sub),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      spacing: 12,
                      runSpacing: 4,
                      children: [
                        const Text('종료 예상', style: TextStyle(color: AppColors.sub)),
                        Text(
                          eta == null ? '예상 시간 없음' : friendlyEta(eta, now),
                          style: TextStyle(fontWeight: FontWeight.w600, fontSize: large ? 14 : 16),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

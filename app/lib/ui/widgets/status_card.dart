import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/colors.dart';
import '../../data/models.dart';

String friendlyEta(DateTime? t) {
  if (t == null) return '계산 중';
  final m = t.difference(DateTime.now()).inMinutes;
  if (m <= 0) return '곧 끝나요';
  if (m < 60) return '약 $m분 뒤 끝나요';
  return '${DateFormat('a h:mm', 'ko_KR').format(t.toLocal())}쯤 끝나요';
}

String friendlyPhase(Infusion i) {
  if (i.status == 'PRESCRIBED') return '준비 중이에요';
  if (i.status == 'PAUSED') return '잠시 멈춤';
  return switch (i.phase) {
    'MONITOR' => switch (i.label) {
        'FREE_FLOW' => '너무 빨리 들어가는 것 같아요 · 간호사 확인 중',
        'OCCLUSION' => '잘 안 들어가는 것 같아요 · 간호사 확인 중',
        _ => '순조롭게 들어가고 있어요',
      },
    'CALIB' || 'SETTLING' => '속도를 재는 중이에요',
    'IDLE' => '수액이 걸려 있지 않아요',
    _ => '확인 중',
  };
}

/// 투여 1건 카드: 진행 원형 + 남은 % · 끝나는 시간 · 쉬운 말 상태
class StatusCard extends StatelessWidget {
  final Infusion inf;
  const StatusCard({super.key, required this.inf});

  @override
  Widget build(BuildContext context) {
    final c = AppColors.of(inf.color);
    final pct = (inf.remainingPct.clamp(0, 100)) / 100;
    return Card(
      elevation: 0,
      color: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22), side: BorderSide(color: c.withValues(alpha: .35), width: 1.5)),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(children: [
          SizedBox(
            width: 92,
            height: 92,
            child: Stack(alignment: Alignment.center, children: [
              SizedBox.expand(
                child: TweenAnimationBuilder<double>(
                  tween: Tween(end: pct.toDouble()),
                  duration: const Duration(milliseconds: 700),
                  builder: (_, v, __) => CircularProgressIndicator(
                      value: v, strokeWidth: 10, backgroundColor: c.withValues(alpha: .15), color: c, strokeCap: StrokeCap.round),
                ),
              ),
              Text('${inf.remainingPct.round()}%', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: c)),
            ]),
          ),
          const SizedBox(width: 18),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(inf.drugName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.text)),
              const SizedBox(height: 4),
              Text(friendlyPhase(inf), style: TextStyle(fontSize: 15, color: c, fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              Row(children: [
                const Icon(Icons.schedule_rounded, size: 18, color: AppColors.sub),
                const SizedBox(width: 4),
                Flexible(child: Text(friendlyEta(inf.etaAt), style: const TextStyle(fontSize: 15, color: AppColors.text))),
              ]),
            ]),
          ),
        ]),
      ),
    );
  }
}

/// 투약 정보 (용량 · 속도 · 담당)
class MedicationInfoCard extends StatelessWidget {
  final PatientStatus s;
  const MedicationInfoCard({super.key, required this.s});

  @override
  Widget build(BuildContext context) {
    Widget row(IconData ic, String k, String v) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 7),
          child: Row(children: [
            Icon(ic, size: 20, color: AppColors.primary),
            const SizedBox(width: 10),
            Expanded(child: Text(k, style: const TextStyle(color: AppColors.sub, fontSize: 15))),
            const SizedBox(width: 12),
            Text(v, textAlign: TextAlign.right, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
          ]),
        );
    return Card(
      elevation: 0,
      color: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 14, 18, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('투약 정보', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          for (final i in s.active) ...[
            row(Icons.medication_liquid_rounded, i.drugName, '${i.volumeMl.round()} mL'),
            if (i.rxRateMlh != null) row(Icons.speed_rounded, '처방 속도', '${i.rxRateMlh!.round()} mL/h'),
          ],
          row(Icons.badge_rounded, '담당 간호사', s.nurseName.isEmpty ? '—' : '${s.nurseName} 간호사'),
          row(Icons.sensors_rounded, '스마트 폴대', s.deviceOnline ? '연결됨 · AI 감시 중' : '연결 끊김'),
        ]),
      ),
    );
  }
}

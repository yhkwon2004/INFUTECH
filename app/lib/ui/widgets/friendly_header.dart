import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';

import '../../core/colors.dart';
import '../../data/models.dart';
import 'app_info.dart';

class FriendlyHeader extends StatelessWidget {
  final PatientStatus? status;
  final bool live, failed, largeText;
  final DateTime? lastReceived;
  final VoidCallback onText, onAccount;
  const FriendlyHeader({
    super.key,
    required this.status,
    required this.live,
    required this.failed,
    required this.lastReceived,
    required this.largeText,
    required this.onText,
    required this.onAccount,
  });

  @override
  Widget build(BuildContext context) {
    final s = status;
    final time = lastReceived == null ? '' : DateFormat('HH:mm:ss').format(lastReceived!.toLocal());
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Expanded(child: Brand()),
            IconButton(
              onPressed: onText,
              isSelected: largeText,
              icon: Icon(largeText ? Icons.text_decrease_rounded : Icons.text_increase_rounded),
              tooltip: largeText ? '기본 글자 크기' : '글자 크게',
            ),
            IconButton(
              onPressed: onAccount,
              icon: const Icon(Icons.account_circle_outlined),
              tooltip: '내 계정',
            ),
          ],
        ),
        const SizedBox(height: 8),
        const Divider(height: 1),
        const SizedBox(height: 20),
        SizedBox(
          width: double.infinity,
          child: Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 12,
            runSpacing: 4,
            children: [
              Text(
                s == null ? '내 수액' : '${s.name} 님',
                style: const TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.w700,
                  color: AppColors.navy,
                  letterSpacing: -.5,
                ),
              ),
              if (s != null && s.bedLabel.isNotEmpty)
                Text(
                  s.bedLabel,
                  style: const TextStyle(fontWeight: FontWeight.w600, color: AppColors.navy),
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 4,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Icon(
              failed
                  ? Icons.cloud_off_outlined
                  : live
                  ? Icons.sensors
                  : Icons.sync,
              size: 16,
              color: failed ? AppColors.warning : AppColors.sub,
            ),
            Text(
              failed
                  ? '업데이트 중단'
                  : s == null
                  ? '상태 확인 중'
                  : live
                  ? '실시간 연결'
                  : '10초마다 갱신',
              style: const TextStyle(color: AppColors.sub),
            ),
            if (lastReceived != null) Text('·  마지막 수신 $time', style: const TextStyle(color: AppColors.sub)),
          ],
        ),
      ],
    );
  }
}

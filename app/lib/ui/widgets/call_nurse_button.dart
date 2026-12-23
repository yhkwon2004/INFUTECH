import 'package:material_ui/material_ui.dart';

import '../../core/colors.dart';
import '../../data/api.dart';

/// 호출 접수와 간호사 확인은 서버가 보낸 상태로만 구분한다.
class CallNurseButton extends StatefulWidget {
  final Future<void> Function() onCall;
  final bool pending, noticesFailed;
  const CallNurseButton({super.key, required this.onCall, this.pending = false, this.noticesFailed = false});
  @override
  State<CallNurseButton> createState() => _CallNurseButtonState();
}

class _CallNurseButtonState extends State<CallNurseButton> {
  bool _busy = false;
  String? _error;

  @override
  void didUpdateWidget(CallNurseButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.pending != oldWidget.pending) _error = null;
  }

  Future<void> _press() async {
    if (_busy) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        scrollable: true,
        title: Text(widget.pending ? '다시 호출할까요?' : '간호사를 부를까요?'),
        content: const Text('병동에 호출을 보냅니다. 긴급한 상황에서는 병실 호출벨을 바로 눌러 주세요.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('취소')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('호출하기')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.onCall();
    } catch (e) {
      _error = e is ApiException && e.status == 409
          ? '침상을 확인할 수 없어요. 병실 호출벨을 눌러 주세요.'
          : '호출 접수를 확인할 수 없어요. 병실 호출벨을 눌러 주세요.';
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      if (_error != null || widget.pending)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Semantics(
            liveRegion: true,
            child: Text(
              _error ?? (widget.noticesFailed ? '호출 접수 · 응답을 불러올 수 없어요' : '호출 접수 · 간호사 확인 대기 중'),
              textAlign: TextAlign.center,
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: _error == null ? AppColors.text : AppColors.critical,
              ),
            ),
          ),
        ),
      FilledButton.icon(
        onPressed: _busy ? null : _press,
        style: FilledButton.styleFrom(backgroundColor: AppColors.primary, padding: const EdgeInsets.all(16)),
        icon: _busy
            ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
            : const Icon(Icons.notifications_active_outlined, size: 24),
        label: Text(
          _busy
              ? '전송 중'
              : widget.pending
              ? '간호사 다시 호출'
              : '간호사 호출',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
    ],
  );
}

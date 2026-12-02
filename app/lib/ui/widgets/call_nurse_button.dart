import 'package:flutter/material.dart';
import '../../core/colors.dart';

/// 큰 빨간 '간호사 호출' 버튼 — 실수로 누르지 않게 확인 한 번
class CallNurseButton extends StatefulWidget {
  final Future<String> Function() onCall;
  const CallNurseButton({super.key, required this.onCall});
  @override
  State<CallNurseButton> createState() => _CallNurseButtonState();
}

class _CallNurseButtonState extends State<CallNurseButton> {
  bool _busy = false;
  DateTime? _calledAt;

  Future<void> _press() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('간호사를 부를까요?'),
        content: const Text('간호사 스테이션에 바로 알림이 가요.', style: TextStyle(fontSize: 16)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('취소', style: TextStyle(fontSize: 17))),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.critical),
            onPressed: () => Navigator.pop(c, true),
            child: const Text('호출하기', style: TextStyle(fontSize: 17)),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    try {
      final m = await widget.onCall();
      setState(() => _calledAt = DateTime.now());
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m, style: const TextStyle(fontSize: 16))));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('호출 실패: $e')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final recent = _calledAt != null && DateTime.now().difference(_calledAt!).inMinutes < 5;
    return SizedBox(
      height: 76,
      child: FilledButton.icon(
        onPressed: _busy ? null : _press,
        style: FilledButton.styleFrom(
          backgroundColor: recent ? const Color(0xFFEF9A9A) : AppColors.critical,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          elevation: 3,
        ),
        icon: _busy
            ? const SizedBox(width: 26, height: 26, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 3))
            : const Icon(Icons.notifications_active_rounded, size: 30),
        label: Text(recent ? '호출했어요 · 곧 와요' : '간호사 호출', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
      ),
    );
  }
}

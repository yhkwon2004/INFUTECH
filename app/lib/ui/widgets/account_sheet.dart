import 'package:material_ui/material_ui.dart';

import '../../core/colors.dart';
import '../../data/notify.dart';
import '../../main.dart';
import '../google/google_button.dart';
import 'app_info.dart';

void showAccountSheet(BuildContext context) {
  appState.loadGoogleLink();
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    builder: (_) => const _AccountSheet(),
  );
}

class _AccountSheet extends StatefulWidget {
  const _AccountSheet();
  @override
  State<_AccountSheet> createState() => _AccountSheetState();
}

class _AccountSheetState extends State<_AccountSheet> {
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _syncPermissions();
  }

  Future<void> _syncPermissions() async {
    try {
      await Notify.instance.check();
      if (mounted) setState(() {});
    } catch (_) {
      if (mounted) setState(() => _error = '휴대폰 설정에서 알림 권한을 확인해 주세요.');
    }
  }

  Future<void> _setNotifications(bool value) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    final changed = await Notify.instance.setEnabled(value);
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (!changed) _error = '설정을 바꿀 수 없어요. 휴대폰 설정에서 MEDIPOLE 알림 권한을 확인해 주세요.';
    });
  }

  Future<void> _confirm({required bool logout}) async {
    final action = logout ? '로그아웃' : '연결 해제';
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        scrollable: true,
        title: Text(logout ? '로그아웃할까요?' : 'Google 연결을 해제할까요?'),
        content: Text(logout ? '수액 상태와 알림을 다시 확인하려면 로그인이 필요해요.' : '다음에는 휴대폰 번호와 PIN으로 로그인해 주세요.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: const Text('취소')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: Text(action)),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      if (logout) {
        Navigator.pop(context);
        await appState.logout();
      } else {
        await appState.unlinkGoogle();
      }
    } catch (_) {
      _error = '처리할 수 없어요. 잠시 후 다시 시도해 주세요.';
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: appState,
    builder: (context, _) {
      final email = appState.googleEmail;
      final s = appState.status;
      return SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  const Expanded(
                    child: Text('내 계정', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    tooltip: '닫기',
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              if (s != null) Text('${s.name} · ${s.bedLabel}', style: const TextStyle(color: AppColors.sub)),
              const SizedBox(height: 16),
              if (Notify.instance.supported)
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('휴대폰 알림'),
                  subtitle: const Text('앱이 실행 중일 때 수액 상태 변화와 간호사 확인을 알려 드려요.'),
                  value: Notify.instance.enabled,
                  onChanged: _busy ? null : _setNotifications,
                ),
              if (email != null || appState.googleOn) ...[
                const SizedBox(height: 16),
                const Text('Google 로그인', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),
                if (email != null) ...[
                  Text(email),
                  TextButton(
                    onPressed: _busy ? null : () => _confirm(logout: false),
                    child: const Text('연결 해제'),
                  ),
                ] else ...[
                  const Text('연결하면 다음부터 Google 계정으로 로그인할 수 있어요.'),
                  const SizedBox(height: 12),
                  const GoogleButton(),
                ],
              ],
              if (_error != null || appState.googleError != null)
                Text(_error ?? appState.googleError!, style: const TextStyle(color: AppColors.critical)),
              const Divider(height: 32),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.info_outline),
                title: const Text('이용 및 개인정보 안내'),
                onTap: () => showAppInfo(context),
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.logout_rounded),
                title: const Text('로그아웃'),
                onTap: _busy ? null : () => _confirm(logout: true),
              ),
            ],
          ),
        ),
      );
    },
  );
}

import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';

import '../../core/colors.dart';
import '../../data/models.dart';
import '../../main.dart';
import '../widgets/account_sheet.dart';
import '../widgets/call_nurse_button.dart';
import '../widgets/friendly_header.dart';
import '../widgets/status_card.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  bool _expanded = false;
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(onResume: () => appState.refresh());
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      ListenableBuilder(listenable: appState, builder: (context, _) => _build(context));

  Widget _build(BuildContext context) {
    final s = appState.status;
    final active = s?.active ?? [];
    final main = s?.main;
    final failed = appState.statusFailed;
    final notices = appState.notices;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: appState.refresh,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            children: [
              Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 600),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        FriendlyHeader(
                          status: s,
                          live: appState.live,
                          failed: failed,
                          largeText: appState.largeText,
                          lastReceived: appState.lastReceived,
                          onText: appState.toggleText,
                          onAccount: () => showAccountSheet(context),
                        ),
                        const SizedBox(height: 20),
                        if (appState.banner != null)
                          _Message(
                            appState.banner!,
                            trailing: IconButton(
                              icon: const Icon(Icons.close),
                              tooltip: '알림 닫기',
                              onPressed: appState.dismissBanner,
                            ),
                          ),
                        if (failed && s?.color == 'RED')
                          const _Message('마지막 수신 시 수액 확인이 필요했어요. 병실 호출벨로 간호사에게 알려 주세요.', urgent: true),
                        if (failed)
                          _Message('최신 수액 상태를 불러올 수 없어요. 인터넷 연결을 확인해 주세요.', warning: true, trailing: _retry())
                        else if (s == null)
                          const Padding(
                            padding: EdgeInsets.all(40),
                            child: Center(child: CircularProgressIndicator(semanticsLabel: '상태 불러오는 중')),
                          )
                        else ...[
                          if (s.color == 'RED')
                            const _Message('수액 상태를 간호사에게 확인해 주세요.', urgent: true)
                          else if (s.color == 'ORANGE')
                            _Message(
                              s.friendlyText.isEmpty ? '수액 상태를 확인해 주세요.' : s.friendlyText,
                              warning: true,
                            ),
                          if (active.isNotEmpty && !s.deviceOnline)
                            const _Message('폴대와 연결이 끊겼어요. 잔량과 예상 시간은 다시 연결되면 표시돼요.', warning: true),
                          if (active.isEmpty)
                            const Card(
                              child: Padding(
                                padding: EdgeInsets.all(24),
                                child: Text('현재 진행 중인 수액이 없어요.', textAlign: TextAlign.center),
                              ),
                            )
                          else
                            for (final i in [if (main != null) main, ...active.where((i) => i != main)])
                              Padding(
                                padding: const EdgeInsets.only(bottom: 12),
                                child: StatusCard(
                                  key: ValueKey(i.id),
                                  inf: i,
                                  online: s.deviceOnline,
                                  now: s.serverTime ?? DateTime.now(),
                                  primary: active.length > 1 && main == i,
                                ),
                              ),
                          if (s.nurseName.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              child: Text(
                                '담당 간호사  ${s.nurseName}',
                                style: const TextStyle(color: AppColors.sub),
                              ),
                            ),
                        ],
                        const SizedBox(height: 20),
                        const Text('최근 알림', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 12),
                        if (appState.noticesFailed)
                          _Message('최신 알림을 불러올 수 없어요.', warning: true, trailing: _retry())
                        else if (!appState.noticesLoaded)
                          const Text('알림을 불러오고 있어요.', style: TextStyle(color: AppColors.sub))
                        else if (notices.isEmpty)
                          const Text('새 알림이 없어요.', style: TextStyle(color: AppColors.sub)),
                        if (notices.isNotEmpty)
                          Card(
                            child: Column(
                              children: [
                                for (final n in notices.take(_expanded ? notices.length : 3)) ...[
                                  if (n != notices.first) const Divider(height: 1),
                                  _NoticeRow(n),
                                ],
                                if (notices.length > 3)
                                  TextButton(
                                    onPressed: () => setState(() => _expanded = !_expanded),
                                    child: Text(_expanded ? '접기' : '알림 ${notices.length - 3}개 더 보기'),
                                  ),
                              ],
                            ),
                          ),
                        const SizedBox(height: 24),
                        const Text(
                          '긴급한 상황에서는 병실 호출벨을 눌러 주세요.',
                          style: TextStyle(color: AppColors.sub),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: Material(
        color: Colors.white,
        child: SafeArea(
          top: false,
          child: Align(
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: BoxConstraints(maxWidth: 600, maxHeight: MediaQuery.sizeOf(context).height * .45),
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                child: CallNurseButton(
                  onCall: appState.callNurse,
                  pending: appState.awaitingNurse,
                  noticesFailed: appState.noticesFailed,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _retry() => TextButton(onPressed: () => appState.refresh(), child: const Text('재시도'));
}

class _Message extends StatelessWidget {
  final String text;
  final bool urgent, warning;
  final Widget? trailing;
  const _Message(this.text, {this.urgent = false, this.warning = false, this.trailing});

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 12),
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: urgent
          ? AppColors.criticalSoft
          : warning
          ? AppColors.warningSoft
          : AppColors.soft,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Row(
      children: [
        Icon(
          urgent ? Icons.error : Icons.info_outline,
          size: 20,
          color: urgent
              ? AppColors.critical
              : warning
              ? AppColors.warning
              : AppColors.primary,
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Semantics(
            liveRegion: true,
            child: Text(text, style: const TextStyle(fontWeight: FontWeight.w600)),
          ),
        ),
        if (trailing != null) trailing!,
      ],
    ),
  );
}

class _NoticeRow extends StatelessWidget {
  final Notice notice;
  const _NoticeRow(this.notice);

  @override
  Widget build(BuildContext context) {
    final call = notice.type == 'NURSE_CALL';
    final created = notice.createdAt.toLocal();
    final date = DateFormat('M월 d일 a h:mm', 'ko_KR').format(created);
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Icon(
            call ? Icons.notifications_active_outlined : Icons.water_drop_outlined,
            color: notice.status == 'OPEN' ? AppColors.warning : AppColors.sub,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(notice.message, style: const TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                Text(
                  '$date · ${notice.statusText}',
                  style: const TextStyle(color: AppColors.sub, fontSize: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

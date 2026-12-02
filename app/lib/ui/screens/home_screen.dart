import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/colors.dart';
import '../../main.dart';
import '../widgets/account_sheet.dart';
import '../widgets/call_nurse_button.dart';
import '../widgets/friendly_header.dart';
import '../widgets/status_card.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: appState, builder: (context, _) => _build(context));

  Widget _build(BuildContext context) {
    final s = appState.status;
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: appState.refresh,
        child: CustomScrollView(slivers: [
          SliverToBoxAdapter(
            child: FriendlyHeader(s: s, live: appState.live, onLogout: appState.logout, onText: appState.toggleText, onAccount: () => showAccountSheet(context)),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
            sliver: SliverList.list(children: [
              if (appState.banner != null)
                Card(
                  color: const Color(0xFFFFF3E0),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                  child: ListTile(
                    leading: const Icon(Icons.info_rounded, color: AppColors.warning),
                    title: Text(appState.banner!, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                    trailing: IconButton(icon: const Icon(Icons.close), onPressed: appState.dismissBanner),
                  ),
                ),
              if (s == null)
                const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()))
              else if (s.active.isEmpty)
                const Card(
                  elevation: 0,
                  child: Padding(
                    padding: EdgeInsets.all(28),
                    child: Text('지금은 들어가는 수액이 없어요', textAlign: TextAlign.center, style: TextStyle(fontSize: 17, color: AppColors.sub)),
                  ),
                )
              else ...[
                for (final i in s.active) Padding(padding: const EdgeInsets.only(bottom: 10), child: StatusCard(inf: i)),
                MedicationInfoCard(s: s),
              ],
              const SizedBox(height: 14),
              const Text('  알림', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
              const SizedBox(height: 6),
              if (appState.notices.isEmpty)
                const Padding(padding: EdgeInsets.all(16), child: Text('새 알림이 없어요', style: TextStyle(color: AppColors.sub)))
              else
                Card(
                  elevation: 0,
                  color: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                  child: Column(children: [
                    for (final n in appState.notices.take(8))
                      ListTile(
                        leading: Icon(
                          n.type == 'NURSE_CALL' ? Icons.notifications_active_rounded : n.type == 'RECOVERED' ? Icons.check_circle_rounded : Icons.water_drop_rounded,
                          color: n.status == 'OPEN' ? AppColors.warning : AppColors.normal,
                        ),
                        title: Text(n.message, style: const TextStyle(fontSize: 15)),
                        subtitle: Text(
                            '${DateFormat('a h:mm', 'ko_KR').format(n.createdAt.toLocal())} · ${n.status == 'OPEN' ? '처리 중' : '간호사 확인'}'),
                      ),
                  ]),
                ),
            ]),
          ),
        ]),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 560),
          child: SizedBox(width: double.infinity, child: CallNurseButton(onCall: appState.callNurse)),
        ),
      ),
    );
  }
}

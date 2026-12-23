import 'package:material_ui/material_ui.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/colors.dart';

class Brand extends StatelessWidget {
  const Brand({super.key});
  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Image.asset('assets/mark.png', height: 32, excludeFromSemantics: true),
      const SizedBox(width: 8),
      const Flexible(
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            'MEDIPOLE',
            style: TextStyle(
              color: AppColors.primary,
              fontSize: 16,
              fontWeight: FontWeight.w700,
              letterSpacing: 1,
            ),
          ),
        ),
      ),
    ],
  );
}

void showAppInfo(BuildContext context) {
  const operatorName = String.fromEnvironment('OPERATOR_NAME');
  const email = String.fromEnvironment('SUPPORT_EMAIL');
  final policy = Uri.tryParse(const String.fromEnvironment('PRIVACY_URL'));
  final package = PackageInfo.fromPlatform();
  Future<void> open(BuildContext context, Uri uri) async {
    try {
      if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return;
    } catch (_) {}
    if (context.mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('링크를 열 수 없어요. 설치된 앱을 확인해 주세요.')));
    }
  }

  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    builder: (context) => SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                const Expanded(child: Brand()),
                IconButton(
                  tooltip: '닫기',
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close),
                ),
              ],
            ),
            const SizedBox(height: 16),
            const Text('이용 안내', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            const Text('입원 중 수액 상태와 예상 시간을 확인하고 간호사를 호출할 수 있어요. 실제 상태와 표시가 다를 수 있어요. 수액 속도는 직접 조절하지 마세요.'),
            const SizedBox(height: 12),
            const Text('이 앱은 의료진의 판단이나 응급 호출 장치를 대신하지 않아요. 불편하거나 긴급한 상황에서는 병실 호출벨로 의료진에게 바로 알려 주세요.'),
            const SizedBox(height: 20),
            const Text('개인정보 처리 안내', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            const Text(
              '본인 확인을 위해 휴대폰 번호와 PIN을 서버에 전송해요. Google 연결을 선택하면 인증 토큰을 전송하고 계정 식별자와 이메일을 연결해요. 내 계정에서 연결을 해제할 수 있어요.',
            ),
            const SizedBox(height: 12),
            const Text('로그인하면 이름, 침상, 담당 간호사, 수액 처방과 측정값, 알림을 서버에서 받아 표시해요. 호출을 전송하면 병동에 호출 기록이 남아요.'),
            const SizedBox(height: 12),
            const Text(
              '휴대폰 앱에서는 로그인 유지를 위해 인증 토큰과 환자 번호를 기기에 암호화해 저장해요. 로그아웃하면 저장된 로그인 정보가 삭제돼요. 공용 기기에서는 꼭 로그아웃해 주세요.',
            ),
            const SizedBox(height: 12),
            const Text('환자 등록과 정보 정정, 보관 기간, 삭제에 관한 문의는 입원한 병동에 요청해 주세요.'),
            if (operatorName.isNotEmpty) Text('운영자  $operatorName'),
            if (email.isNotEmpty)
              TextButton(
                onPressed: () => open(context, Uri(scheme: 'mailto', path: email)),
                child: Text(email),
              ),
            if (policy != null && policy.scheme == 'https' && policy.host.isNotEmpty)
              TextButton(onPressed: () => open(context, policy), child: const Text('개인정보처리방침')),
            const SizedBox(height: 12),
            FutureBuilder<PackageInfo>(
              future: package,
              builder: (context, snapshot) {
                final info = snapshot.data;
                final version = info == null ? '' : '${info.version} (${info.buildNumber})';
                return OutlinedButton(
                  onPressed: () => showLicensePage(
                    context: context,
                    applicationName: 'MEDIPOLE',
                    applicationVersion: version,
                  ),
                  child: Text('오픈소스 라이선스  $version'),
                );
              },
            ),
          ],
        ),
      ),
    ),
  );
}

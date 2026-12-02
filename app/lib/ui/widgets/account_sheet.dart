import 'package:flutter/material.dart';
import '../../core/colors.dart';
import '../../main.dart';
import '../google/google_button.dart';

/// 내 계정: 구글 연결 상태 · 연결 · 해제
void showAccountSheet(BuildContext context) {
  appState.loadGoogleLink();
  showModalBottomSheet(
    context: context,
    showDragHandle: true,
    builder: (_) => ListenableBuilder(
      listenable: appState,
      builder: (context, _) {
        final email = appState.googleEmail;
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              const Text('내 계정', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              const SizedBox(height: 4),
              Text(appState.status == null ? '' : '${appState.status!.name} · ${appState.status!.bedLabel}', style: const TextStyle(color: AppColors.sub)),
              const SizedBox(height: 20),
              const Text('구글 로그인', style: TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              if (email != null) ...[
                Row(children: [
                  const Icon(Icons.check_circle_rounded, color: AppColors.normal, size: 20),
                  const SizedBox(width: 8),
                  Expanded(child: Text('$email 연결됨', style: const TextStyle(fontSize: 15))),
                  TextButton(onPressed: appState.unlinkGoogle, child: const Text('연결 해제')),
                ]),
              ] else if (appState.googleOn) ...[
                const Text('연결하면 다음부터 구글로 바로 로그인해요.', style: TextStyle(color: AppColors.sub)),
                const SizedBox(height: 12),
                const GoogleButton(),
              ] else
                const Text('이 병원은 구글 로그인을 쓰지 않아요.', style: TextStyle(color: AppColors.sub)),
              if (appState.googleError != null)
                Padding(padding: const EdgeInsets.only(top: 8), child: Text(appState.googleError!, style: const TextStyle(color: AppColors.critical))),
            ]),
          ),
        );
      },
    ),
  );
}

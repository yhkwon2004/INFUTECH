import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import '../../core/colors.dart';
import '../../data/google_auth.dart';
import 'web_button_stub.dart' if (dart.library.js_interop) 'web_button_web.dart';

/// 'Google로 계속하기' — 모바일은 우리 버튼, 웹은 구글 SDK 버튼
class GoogleButton extends StatelessWidget {
  const GoogleButton({super.key});

  @override
  Widget build(BuildContext context) {
    final g = GoogleAuth.instance;
    if (!g.ready) return const SizedBox.shrink();
    if (kIsWeb || !g.canUseOwnButton) return Center(child: googleWebButton());
    return SizedBox(
      height: 52,
      child: OutlinedButton(
        onPressed: g.start,
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.text,
          side: const BorderSide(color: Color(0xFFDADCE0)),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
        child: const Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          Text('G', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Color(0xFF4285F4))),
          SizedBox(width: 10),
          Text('Google로 계속하기', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
        ]),
      ),
    );
  }
}

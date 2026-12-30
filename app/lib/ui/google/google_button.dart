import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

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
    return const GoogleBrandButton();
  }
}

/// Google 브랜딩 가이드 규격 버튼 (라이트 테마)
/// 바탕 #FFFFFF · 테두리 #747775 1px · 글자 #1F1F1F, Google Sans Medium 14/20,
/// 높이 40 · 로고 20(공식 표준색 G, 크기 · 색 변경 금지),
/// 여백: Android 왼 12 · 로고–글자 10 · 오른 12 / iOS 왼 16 · 로고–글자 12 · 오른 16
class GoogleBrandButton extends StatelessWidget {
  final String label;
  const GoogleBrandButton({super.key, this.label = 'Google 계정으로 계속하기'});

  @override
  Widget build(BuildContext context) {
    final ios = Theme.of(context).platform == TargetPlatform.iOS;
    return SizedBox(
      height: 40,
      child: OutlinedButton(
        onPressed: GoogleAuth.instance.start,
        style: OutlinedButton.styleFrom(
          backgroundColor: Colors.white,
          foregroundColor: const Color(0xFF1F1F1F),
          overlayColor: const Color(0xFF1F1F1F),
          side: const BorderSide(color: Color(0xFF747775), width: 1),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)), // pill
          padding: EdgeInsets.only(left: ios ? 16 : 12, right: ios ? 16 : 12),
          minimumSize: const Size(0, 40),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Image.asset('assets/google_g.png', width: 20, height: 20),
            SizedBox(width: ios ? 12 : 10),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontFamily: 'Google Sans',
                  fontFamilyFallback: ['Roboto', 'sans-serif'],
                  fontWeight: FontWeight.w500,
                  fontSize: 14,
                  height: 20 / 14,
                  letterSpacing: 0.25,
                  color: Color(0xFF1F1F1F),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

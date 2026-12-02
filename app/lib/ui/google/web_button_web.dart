import 'package:flutter/widgets.dart';
import 'package:google_sign_in_web/web_only.dart' as web;

/// 웹: 구글 정책상 구글 SDK가 그린 버튼을 써야 한다
Widget googleWebButton() => SizedBox(
      height: 44,
      child: web.renderButton(
        configuration: web.GSIButtonConfiguration(
          text: web.GSIButtonText.continueWith,
          shape: web.GSIButtonShape.pill,
          size: web.GSIButtonSize.large,
          locale: 'ko',
        ),
      ),
    );

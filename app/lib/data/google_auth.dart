import 'dart:async';

import 'package:google_sign_in/google_sign_in.dart';

/// 구글 로그인 → ID 토큰(credential). 서버가 서명 · 대상(클라이언트 ID)을 검증한다.
/// 클라이언트 ID는 서버 /auth/providers 에서 받는다 (웹 클라이언트 ID = 서버가 검증하는 대상).
/// Android: serverClientId 로 같은 웹 클라이언트 ID를 넘기면 ID 토큰의 대상이 그것이 된다.
/// iOS: --dart-define=GOOGLE_IOS_CLIENT_ID=... 와 Info.plist URL 스킴이 추가로 필요하다.
class GoogleAuth {
  GoogleAuth._();
  static final instance = GoogleAuth._();
  static const _iosClientId = String.fromEnvironment('GOOGLE_IOS_CLIENT_ID');

  bool ready = false;
  final _tokens = StreamController<String>.broadcast();
  final _errors = StreamController<String>.broadcast();

  /// 구글이 돌려준 ID 토큰이 여기로 흐른다 (버튼 · 웹 렌더 버튼 모두)
  Stream<String> get credentials => _tokens.stream;
  Stream<String> get errors => _errors.stream;

  Future<void> init(String webClientId, {required bool isWeb, required bool isIOS}) async {
    if (ready || webClientId.isEmpty) return;
    await GoogleSignIn.instance.initialize(
      clientId: isWeb ? webClientId : (isIOS && _iosClientId.isNotEmpty ? _iosClientId : null),
      serverClientId: isWeb ? null : webClientId,
    );
    GoogleSignIn.instance.authenticationEvents.listen((e) {
      if (e is GoogleSignInAuthenticationEventSignIn) {
        final t = e.user.authentication.idToken;
        if (t != null) {
          _tokens.add(t);
        } else {
          _errors.add('구글 ID 토큰을 받지 못했어요');
        }
      }
    }, onError: (Object e) => _errors.add('구글 로그인 취소 또는 실패'));
    ready = true;
  }

  bool get canUseOwnButton => GoogleSignIn.instance.supportsAuthenticate();

  /// 모바일: 우리 버튼에서 호출. 결과는 [credentials] 로 온다.
  Future<void> start() async {
    try {
      await GoogleSignIn.instance.authenticate();
    } catch (_) {
      _errors.add('구글 로그인 취소 또는 실패');
    }
  }

  Future<void> signOut() => GoogleSignIn.instance.signOut();
}

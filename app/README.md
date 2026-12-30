# INFUTECH 환자 앱

입원 환자가 본인의 수액 채널, 잔량과 종료 예상, 호출 처리 상태를 확인하는 Flutter 앱입니다. 병동에서 등록한 번호와 PIN으로 로그인합니다. 실제 환자 진료에는 검증 전 사용하지 마세요.

## 내 정보 연결

- 병동에 등록한 휴대폰 번호를 입력하거나 붙여 넣습니다. 예를 들어 `010-0000-0000`, `010 0000 0000`, `+82 10 0000 0000`은 같은 국내 번호로 처리합니다.
- ‘다음’으로 PIN 입력란에 이동해 병동에서 받은 6자리 PIN으로 로그인합니다. 인증을 마치면 내 침상과 수액 상태를 자동으로 불러옵니다. PIN을 잊은 경우 담당 간호사에게 문의하세요.
- 운영체제에 이미 저장된 정보를 자동 완성에 사용할 수 있습니다. 앱은 PIN을 저장하지 않고 자동 완성 정보의 신규 저장도 요청하지 않습니다. 공용 기기에서는 사용 후 로그아웃하세요.
- 표시 이름은 INFUTECH입니다. 기존 앱 업데이트와 세션 호환성을 위해 Android·iOS 앱 ID, Dart 패키지명, 저장소 키와 빌드 옵션 이름은 유지합니다.

## 개발 및 테스트

Flutter stable과 Dart 3.14 이상을 사용합니다. Android 빌드에는 JDK 17과 Android SDK 37 이상이 필요합니다. `app/`에서 실행하세요.

```sh
flutter pub get --enforce-lockfile
flutter analyze --no-pub
flutter test --no-pub
flutter run -d chrome --dart-define=API_BASE=http://localhost:8081
```

- 개발 서버와 가상 환자는 [로컬 실행 안내](../README.md)를 참고하세요. 앱에는 로그인 정보를 미리 채우지 않습니다. 웹에서는 세션을 메모리에만 유지합니다.
- 출시 모드에서는 빌드할 때 지정한 HTTPS 서버만 사용합니다. `API_BASE`의 기본값은 `https://infutech-server.vercel.app`입니다. 별도 시험 서버를 지정할 때는 경로나 쿼리를 제외한 HTTPS 주소를 사용하세요.
- 상태는 실시간 연결과 보조 조회로 업데이트합니다. 최근 알림은 10초마다 조회합니다. 휴대폰 알림은 ‘내 계정’에서 켜며 앱이 종료된 동안의 수신은 보장되지 않습니다.
- 알림의 ‘간호사 확인’은 호출 확인 기록을 뜻합니다. 긴급 상황에서는 병실 호출벨을 사용하세요.

## Android 빌드

테스트 환경에서만 임시 디버그 서명을 명시적으로 허용합니다. 이 서명으로 만든 파일은 Play에 제출하지 마세요.

```sh
MEDIPOLE_TEST_SIGNING=true flutter build appbundle --release --no-pub
MEDIPOLE_TEST_SIGNING=true flutter build apk --release --no-pub
```

정식 서명에는 `android/key.properties`와 키 저장소가 필요합니다. 실제 운영자명, 지원 이메일, 공개 방침 주소가 확정되면 AAB와 APK에 같은 값을 전달하세요. 비어 있는 항목의 링크는 표시되지 않습니다.

```sh
flutter build appbundle --release --no-pub \
  --dart-define="OPERATOR_NAME=$OPERATOR_NAME" \
  --dart-define="SUPPORT_EMAIL=$SUPPORT_EMAIL" \
  --dart-define="PRIVACY_URL=$PRIVACY_URL"
```

[서명 및 워크플로 설정](../docs/DEPLOY.md)과 [스토어 제출 전 점검표](../docs/PLAY_STORE.md)를 함께 확인하세요.

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'core/colors.dart';
import 'data/app_state.dart';
import 'ui/screens/home_screen.dart';
import 'ui/screens/login_screen.dart';

final appState = AppState();

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('ko_KR');
  appState.init(isWeb: kIsWeb, isIOS: !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS);
  runApp(const MediPoleApp());
}

class MediPoleApp extends StatelessWidget {
  const MediPoleApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: appState,
      builder: (context, _) => MaterialApp(
        title: 'MEDIPOLE',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: AppColors.primary),
          scaffoldBackgroundColor: AppColors.bg,
          useMaterial3: true,
          fontFamilyFallback: const ['Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'sans-serif'],
        ),
        // 어르신을 위한 '글자 크게' — 전체 글자 배율 1.25
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(appState.largeText ? 1.25 : 1.0)),
          child: child!,
        ),
        home: !appState.ready
            ? const Scaffold(body: Center(child: CircularProgressIndicator()))
            : appState.loggedIn
                ? const HomeScreen()
                : const LoginScreen(),
      ),
    );
  }
}

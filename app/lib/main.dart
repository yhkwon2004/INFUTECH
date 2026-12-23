import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'core/colors.dart';
import 'data/app_state.dart';
import 'ui/screens/home_screen.dart';
import 'ui/screens/login_screen.dart';

final appState = AppState();

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  LicenseRegistry.addLicense(() async* {
    yield LicenseEntryWithLineBreaks(['Pretendard'], await rootBundle.loadString('assets/fonts/OFL.txt'));
  });
  await initializeDateFormatting('ko_KR');
  appState.init(isWeb: kIsWeb, isIOS: !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS);
  runApp(const MediPoleApp());
}

class MediPoleApp extends StatelessWidget {
  const MediPoleApp({super.key});

  @override
  Widget build(BuildContext context) {
    const border = OutlineInputBorder(
      borderSide: BorderSide(color: AppColors.line),
      borderRadius: BorderRadius.all(Radius.circular(8)),
    );
    final theme = ThemeData(
      colorScheme: ColorScheme.fromSeed(seedColor: AppColors.primary).copyWith(
        primary: AppColors.primary,
        surface: Colors.white,
        onSurface: AppColors.text,
        error: AppColors.critical,
        outlineVariant: AppColors.line,
      ),
      scaffoldBackgroundColor: AppColors.bg,
      dialogTheme: DialogThemeData(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        titleTextStyle: const TextStyle(
          fontFamily: 'Pretendard',
          fontSize: 24,
          fontWeight: FontWeight.w700,
          color: AppColors.text,
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(backgroundColor: Colors.white),
      visualDensity: VisualDensity.standard,
      useMaterial3: true,
      fontFamily: 'Pretendard',
      fontFamilyFallback: const ['Noto Sans KR', 'Apple SD Gothic Neo', 'sans-serif'],
      inputDecorationTheme: const InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: border,
        enabledBorder: border,
        hintStyle: TextStyle(color: AppColors.sub, fontSize: 16),
        contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 56),
          textStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 16, fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: Colors.white,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: AppColors.line),
        ),
      ),
    );
    return ListenableBuilder(
      listenable: appState,
      builder: (context, _) => MaterialApp(
        // 세션 종료 시 계정 시트와 확인창까지 함께 닫는다.
        key: ValueKey(appState.api.patientId),
        title: 'MEDIPOLE',
        locale: const Locale('ko', 'KR'),
        supportedLocales: const [Locale('ko', 'KR')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        debugShowCheckedModeBanner: false,
        theme: theme,
        builder: (context, child) => !appState.largeText
            ? child!
            : MediaQuery.withClampedTextScaling(minScaleFactor: 1.25, child: child!),
        home: !appState.ready
            ? const Scaffold(body: Center(child: CircularProgressIndicator()))
            : appState.loggedIn
            ? const HomeScreen()
            : const LoginScreen(),
      ),
    );
  }
}

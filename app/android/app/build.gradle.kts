import java.util.Properties

// 릴리스 서명: android/key.properties(+ keystore)가 있으면 그 키로, 테스트 빌드에만 디버그 키를 명시적으로 허용한다.
// key.properties · keystore 는 저장소에 올리지 않는다 (.gitignore). CI는 GitHub Secrets 에서 만든다.
val keyProps = Properties().apply {
    val f = rootProject.file("key.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val testSigning = providers.environmentVariable("MEDIPOLE_TEST_SIGNING").orNull == "true"
val hasReleaseKey = keyProps.getProperty("storeFile") != null

android {
    namespace = "com.infuretro.medipole"
    compileSdk = maxOf(flutter.compileSdkVersion, 37)   // 알림 플러그인이 API 37 이상을 요구
    ndkVersion = flutter.ndkVersion

    compileOptions {
        // 알림 플러그인(flutter_local_notifications)이 요구하는 Java 8+ API 디슈가링
        isCoreLibraryDesugaringEnabled = true
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "com.infuretro.medipole"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (hasReleaseKey) {
            create("release") {
                storeFile = file(keyProps.getProperty("storeFile"))
                storePassword = keyProps.getProperty("storePassword")
                keyAlias = keyProps.getProperty("keyAlias")
                keyPassword = keyProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            signingConfig = if (testSigning) signingConfigs.getByName("debug")
                            else signingConfigs.findByName("release")
        }
    }
}

if (!hasReleaseKey && !testSigning) {
    tasks.matching { it.name == "preReleaseBuild" }.configureEach {
        doFirst {
            throw GradleException("릴리스 서명에 android/key.properties가 필요합니다. 테스트 전용은 MEDIPOLE_TEST_SIGNING=true 를 명시하세요.")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}

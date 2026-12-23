# AceCast

AceCast is an Android weather app with current conditions, forecasts, and weather-aware scenes.

## Download AceCast for Android

[![Download AceCast 1.0.0 for Android](https://img.shields.io/badge/Download-AceCast_1.0.0-20D5E8?style=for-the-badge&logo=android&logoColor=white)](https://github.com/abhishekbabu62/AceCast/releases/download/v1.0.0/AceCast-release.apk)

[View release notes](https://github.com/abhishekbabu62/AceCast/releases/tag/v1.0.0)

To install the release APK, uninstall any development build of AceCast first. The release APK uses a different signing key.

## Requirements

- Node.js and npm
- JDK 17
- Android Studio with an Android SDK and an emulator or USB-connected Android device

## Run on Android

Open this folder in VS Code. Start the Metro bundler in one terminal:

```powershell
npm start
```

In a second terminal, build and install the Android app:

```powershell
npm run android
```

To build directly with Gradle, open the `android` folder in Android Studio or run:

```powershell
cd android
.\gradlew.bat assembleDebug
```

The local Android SDK path is recorded in the ignored `android/local.properties` file. It is specific to this Windows machine and is not committed.

# AceCast

AceCast is a JavaScript React Native app created with the React Native Community CLI.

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

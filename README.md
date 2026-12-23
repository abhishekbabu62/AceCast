# AceCast

AceCast is an Android weather app with current conditions, forecasts, and weather-aware scenes.

## Download AceCast for Android

[![Download AceCast 1.0.0 for Android](https://img.shields.io/badge/Download-AceCast_1.0.0-20D5E8?style=for-the-badge&logo=android&logoColor=white)](https://github.com/abhishekbabu62/AceCast/releases/download/v1.0.0/AceCast-release.apk)

[View release notes](https://github.com/abhishekbabu62/AceCast/releases/tag/v1.0.0)

To install the release APK, uninstall any development build of AceCast first. The release APK uses a different signing key.

## Development

You’ll need Node.js, JDK 17, Android Studio with an Android SDK, and an emulator or USB-connected Android device.

From the project folder in VS Code, install the dependencies:

```powershell
npm install
```

Start Metro in one terminal:

```powershell
npm start
```
<!-- gitskins:architecture -->
### How [AceCast](https://github.com/abhishekbabu62/AceCast) works

AceCast is a React Native weather app.

<a href="https://github.com/abhishekbabu62/AceCast"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://www.gitskins.com/api/repo-diagram/image?owner=abhishekbabu62&amp;repo=AceCast&amp;theme=dark&amp;v=1798015090162">
  <img alt="Architecture diagram of abhishekbabu62/AceCast" src="https://www.gitskins.com/api/repo-diagram/image?owner=abhishekbabu62&amp;repo=AceCast&amp;theme=light&amp;v=1798015090162">
</picture></a>

<sub>Drawn from the code by <a href="https://www.gitskins.com">GitSkins</a></sub>
<!-- /gitskins:architecture -->

In a second terminal, build and launch AceCast on your device:

```powershell
npm run android
```

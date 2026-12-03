TWIN BRIDGE CITY: STREET LEGENDS - fighting game project

Run it: open index.html through any local web server (or just upload the folder to a website).

Controls
  Player 1: A/D move, W jump, S block, F punch, G kick, H special
  Player 2: Arrow keys move/jump/block, comma punch, period kick, slash special
  Phone/tablet: on-screen buttons appear automatically.

Turning it into an Android APK / iPhone IPA (with Capacitor, free):
  1. Install Node.js, then in this folder's parent run:
       npm init -y
       npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
       npx cap init "Twin Bridge City" com.yourname.twinbridgecity --web-dir game
  2. Android: npx cap add android   then   npx cap open android   (build the APK in Android Studio)
  3. iPhone:  npx cap add ios       then   npx cap open ios       (needs a Mac with Xcode + Apple developer account)
  4. Lock the app to landscape in Android Studio / Xcode settings.

Adding fighters: each fighter is 5 image parts in assets/ (torso, armF, armB, legF, legB, face)
plus an entry in ROSTER and META inside index.html.

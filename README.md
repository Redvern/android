# redvern for android

a small android app for flackle. it puts flackle.com/app in a native webview shell with the redvern mark,
a real top bar, file uploads, camera and voice permissions, and a share menu. the login stays in the app,
so you sign in once.

this is a client for flackle, not an official flackle app.

## what you get

- the redvern hummingbird in the top bar and the app icon
- flackle.com/app in an android webview, with cookies kept between launches
- the redvern mods: 28 plugins, the built-in developer badge, themes, quickcss and the settings tab; every plugin starts off
- a native top bar: reload and a menu with share, open in browser, copy link and about
- a loading bar and a full offline card with a retry button
- an offline banner when a later page fails
- file uploads through android's document picker
- camera and microphone access for voice messages and video
- links to other apps (mailto, discord, tel) open in the right app
- dark theme, phones and tablets
- a native about page with the flackle server invite, links and privacy note

## open it

you need android studio, jdk 17 and android sdk 35.

1. open the project in android studio
2. let gradle sync
3. pick your phone or emulator and press run

or build from a terminal:

```sh
./gradlew assembleDebug
```

the apk is at `app/build/outputs/apk/debug/app-debug.apk`.

## the apk

github actions builds a debug-signed apk on every push to `main` and puts it on the releases page:

- open the [releases page](https://github.com/Redvern/android/releases/latest)
- download `Redvern.apk`
- allow installs from your browser or file manager, then open the file

the actions tab also keeps the same file as `Redvern-debug-apk`.

the apk is debug-signed for sideloading. it is not on google play, and it is not a signed release build
for the play store. if android refuses an update, uninstall the old build first.

## structure

```
app/src/main/
  java/com/redvern/android/
    MainActivity.java    webview, top bar, uploads, permissions, links
    AboutActivity.java   native about page and external links
  assets/
    MobileMode.js        phone layout for the flackle web app
    RedvernMods.js       the mods bundle, built from Redvern/app
  res/                   layouts, drawables, theme, icon
.github/workflows/android.yml
```

## mods

`app/src/main/assets/RedvernMods.js` is generated from the app repo. after a mod change, run this in
`Redvern/app`, then copy the file into the android assets and commit both repos:

```sh
npm run buildIos
cp dist/RedvernMods.js ../android/app/src/main/assets/RedvernMods.js
```

the phone layout stays in `MobileMode.js`. the mods bundle leaves the mod's own mobile mode off, and
its settings live in the web view's local storage.

## licence

gpl-3.0, same as the redvern app.

# Rakiya on Android

This folder is the phone app. It is the same React Native / Expo project as before. The installed APK does not need the computer to stay switched on.

## Use the app

Open Rakiya. The job list appears straight away. The six listings are fictional examples, so you can browse them but not apply to them.

To try the real path on your own phone:

1. Open **My activity** and create an **employer** account. Use a test `+94` number, a password of at least 10 characters, and a birth date that says you are 18 or older. No text message is sent.
2. Post a job for today, near Gampaha. The town-centre coordinates are already filled in.
3. Sign out. Create a **worker** account with a different test number.
4. Apply to the job you posted. Sign back in as the employer, accept, then confirm the work. Sign in as the worker and confirm the pay.
5. The phone number stays hidden until the employer accepts.

Pull down to refresh. The language control switches English and Tamil. Tamil still needs a native-speaker review. The gear icon can erase everything saved on this phone, or point a development build at a computer.

What you type stays on that phone. Uninstalling the app, or erasing on-phone data, deletes it. Another phone will not see it. Rakiya does not send SMS, WhatsApp, or money.

## Install a ready-made APK

On GitHub, open **Actions → Android APK**, open the latest successful run, and download the **rakiya-android** artifact. Unzip it and copy `rakiya.apk` to the phone. Open the file. If Android asks, allow installation from that source.

The APK is signed with Android's public debug key. That lets you install a newer build over an older one. It is not a Play Store key. See the root README for what a store release still needs.

## Build the APK yourself

You need Node.js 22, JDK 21, and the Android SDK (Android Studio is the easiest way to install the SDK). From this folder:

```powershell
npm ci
npm run build:apk
```

The file is written to:

`android\app\build\outputs\apk\release\app-release.apk`

`npm run build:apk` creates the `android` folder from `app.json`, then builds a release APK with the app code inside it. The `android` folder is generated. Edit `app.json` and the files in `src/` rather than editing the generated folder by hand. Do not commit a keystore.

`npm run test:phone` checks the on-phone hiring rules without a phone. `npm run typecheck` and `npm run lint` check the TypeScript.

## Optional: use the computer server while developing

`Start phone backend.cmd` in the repository root starts the Django server on your private network, port 8001. `Start mobile app.cmd` opens the Expo preview. In a **development** build, the gear icon accepts a private `http://` address such as `http://192.168.1.10:8001`. The installed release APK does not: it keeps using the phone unless the server is HTTPS.

The computer server is still the place for the website, the admin review screen, and shared data. The phone does not include staff dispute resolution. Reports filed on the phone stay open on that phone.

Sessions on the phone are random tokens kept in encrypted storage. Passwords saved on the phone are salted hashes, not the original text. That is enough for this pilot on one device. It is not a hosted login system.

## What is still missing

- No shared marketplace between phones until a server is hosted with HTTPS.
- No SMS check, password recovery, payments, or WhatsApp.
- No iPhone install file. Building one needs a Mac.
- No Play Store listing. The root README lists the account, private signing key, privacy policy, and store forms that are still required.

Publishing this source does not make it open source until a license is chosen. `EXPO_TEMPLATE_LICENSE.txt` applies to Expo starter material only.

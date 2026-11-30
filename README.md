<p align="center"><img src="docs/assets/banner.svg" alt="Rakiya — Work closer to home. A project by Zufar Illyas." width="100%"></p>

<p align="center"><strong>A local-first marketplace for short-term work in Sri Lanka.</strong><br>Created by <a href="https://github.com/zufar17ig">Zufar Illyas</a> · Gampaha pilot concept · Adults 18+</p>

<p align="center"><a href="https://zufar17ig.github.io/rakiya-demo/"><strong>Project showcase</strong></a> &nbsp;·&nbsp; <a href="https://zufar17ig.github.io/rakiya-demo/demo/"><strong>Interactive website demo</strong></a> &nbsp;·&nbsp; <a href="mobile/"><strong>Native app source</strong></a> &nbsp;·&nbsp; <a href="docs/DEVELOPMENT.md"><strong>Developer guide</strong></a></p>

## The idea

Local shops and event organisers need short-notice help. Students and casual workers want flexible opportunities close to home. Rakiya brings both sides into one clear journey—from discovering a nearby job to confirming what happened after the shift.

## Install it on an Android phone

The phone app lives in [`mobile/`](mobile/). It can be installed as an APK and used on its own. Six fictional sample jobs are already on the phone. You can create an employer, post a real test job, sign out, create a worker, apply, accept, and confirm the shift. Nothing is uploaded, and a second phone will not see those accounts. No SMS, WhatsApp message, or payment is sent.

Download the install file directly: **[rakiya.apk](https://github.com/zufar17ig/rakiya-demo/raw/cursor/android-apk-d6ab/rakiya.apk)**. On the phone, open that link, then open the downloaded file and allow installation if Android asks. The first screen is the job list, not a setup form. The gear icon is where on-phone data can be erased.

The same file is also rebuilt by the [Android APK workflow](https://github.com/zufar17ig/rakiya-demo/actions/workflows/android-apk.yml).

This preview APK is signed with Android's public debug key so it can be rebuilt and reinstalled. It is not the key a Play Store app would use.

## See the website

[![Actual Rakiya website interface with fictional sample listings](docs/assets/web-desktop.png)](https://zufar17ig.github.io/rakiya-demo/demo/)

**[Try the interactive demo →](https://zufar17ig.github.io/rakiya-demo/demo/)**

The public demo is read-only and uses fictional jobs. You can browse, search and filter the interface without an account. Full account and hiring workflows run in the local development app; no real vacancy, payment or customer adoption is implied.

## What has been built

| Experience | Implemented in the local app |
| --- | --- |
| Worker accounts | Adult registration, profiles, skills and job applications |
| Employer accounts | Job posting, applicant review, acceptance, decline and hold |
| Nearby discovery | Category/search filters and straight-line distance ranking |
| Contact privacy | Contact details revealed only to accepted matches |
| Job history | Employer work confirmation, worker compensation confirmation and ratings |
| Support tools | Cancellation, withdrawal, private disputes and staff review |
| Language | English/Tamil interface dictionaries; Sinhala-ready structure |
| Platforms | Responsive website and shared native Android/iOS source |

## Native mobile app

The `mobile/` directory contains a **React Native / Expo** app with native controls, encrypted session storage, and opt-in foreground location. On a phone it keeps the marketplace in the app itself. A computer running the Django server is optional, and only a development build can use a private HTTP address on the same Wi-Fi.

**[Browse app source](mobile/) · [How to build the APK](mobile/README.md)**

The installed APK is a release build with the JavaScript bundled inside, so the phone does not need the computer to stay on. iPhone packaging and a physical Samsung A56 test are still pending. The phone image on the showcase is the mobile website, not a photo of this APK.

## A complete hiring loop

**Post → Discover → Apply → Accept → Work → Confirm compensation → Build history**

The two-sided completion record captures what the parties report. It is not independent proof of payment or identity verification.

## Engineering & verification

**Backend:** Python, Django 5.2, SQLite<br>
**Web:** JavaScript, responsive CSS, original procedural character artwork<br>
**Mobile:** TypeScript, React Native, Expo, Expo Router<br>
**Checks:** Django tests, browser journey checks, TypeScript, ESLint, Android/iOS bundle builds and GitHub Actions

29 backend tests passed locally. The browser hiring journey was exercised at desktop and phone widths. Native bundles build for both platforms. [See automated checks](https://github.com/zufar17ig/rakiya-demo/actions) and the [detailed build status](docs/BUILD_STATUS.md).

## What is in this repository

| Folder | What it is |
| --- | --- |
| `mobile/` | The Android and iPhone app. This is the source that becomes the APK. |
| `market/`, `config/`, `templates/`, `static/` | The computer website and its rules. SQLite, no cloud account. |
| `mobile/scripts/build-apk.mjs` | Builds the installable APK on your computer. |
| `.github/workflows/android-apk.yml` | Builds that same APK on GitHub and stores it for download. |
| `.github/workflows/checks.yml` | Runs the automated tests. |
| `docs/` | The public project page and the read-only website demo. |
| `Rakiya.html` | The old pitch page. It is not the running app. |

The generated `mobile/android/` project is created by `npx expo prebuild` when you build. It is not stored in git, so the app source and `mobile/app.json` stay the copy you edit. Do not commit keystores, `.env`, or `.local-secret`.

## Run locally

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-lock.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_examples
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Open `http://127.0.0.1:8000`. After setup, Windows users can double-click **Start Rakiya.cmd**. Use test data only. [Complete setup, admin and security notes →](docs/DEVELOPMENT.md)

## Current stage & next steps

This is a **development prototype**, not a launched employment service. Phone numbers and age declarations are not independently verified. SMS, WhatsApp automation and payment processing are not connected. The APK works on one phone; it does not share jobs with other people. Native dependency security findings, account recovery, production hosting, physical-device verification and real pilot validation remain release work. [Read the current limitations](docs/BUILD_STATUS.md).

### Before a Play Store release

Google will not accept this preview APK. A store release still needs:

- A [Google Play Console](https://play.google.com/console) developer account. Google charges a one-time registration fee (about US$25).
- Your own private signing key, kept offline and never committed. Play App Signing can hold Google's copy. Losing the upload key can block updates. The debug key used by this APK cannot be uploaded.
- An Android App Bundle (`.aab`), which Play requires, instead of this APK.
- A public privacy-policy page. The app can ask for location and it stores names and phone numbers on the device.
- The Play content-rating questionnaire, a data-safety form, store screenshots, and an 18+ age setting.
- A hosted HTTPS server if accounts should work across phones. The website backend in this repo can be that server later; it is not deployed.
- SMS or another real check for phone numbers, a way to recover a forgotten password, and a review of the Tamil wording.

None of that has been purchased or submitted.

## Creator & acknowledgements

**Zufar Illyas — Founder & Product Lead**<br>
Accounting Information Systems student, University of Kelaniya, Sri Lanka.

Developed with AI-assisted implementation and testing. Report/presentation assistance is acknowledged to Fathima Hilmy, Ashini Wageesha, Chandhupa Chamupathi and Isuru Sathsara; exact contribution wording remains subject to confirmation. No ongoing cofounder or operational role is implied.

## License

An open-source license for Rakiya has **not yet been selected**. Public availability does not grant a general reuse license. The [Expo starter notice](mobile/EXPO_TEMPLATE_LICENSE.txt) applies to third-party starter material; dependencies retain their own licenses.

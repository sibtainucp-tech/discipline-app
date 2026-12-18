# Questbound


Bound to your quest. Locked into your day.
Lock in, clear your quests, earn your rewards. A discipline and focus app for students, founders, freelancers and anyone carrying more than one role at once.

## Features

- Multi-role onboarding with subjects, weak subject marking and quiz dates
- Category tiles for Study, Business, Personal, Work and your own areas
- Daily quest path with lock-in timer and phone parking checklist
- Custom tasks with deadlines: assignments, submissions, quizzes, meetings
- Repeating tasks: one time, daily, weekdays, specific days, or daily until a date
- Reminders with escalation for high priority work
- Social slot that only unlocks after focus blocks are genuinely complete
- Points, streak, badges, weekly reward and night report
- Everything stored on the device, no account needed

## Install on Android (APK)

1. Open the Actions tab of this repo and open the latest "Build Android APK" run.
2. Download the `questbound-apk` artifact and unzip it.
3. Copy `questbound.apk` to your phone and tap it.
4. If Android asks, allow installs from your browser or file manager ("Install unknown apps"), then install.

## Install as a web app (PWA)

Serve the built `dist` folder over HTTPS, open the link on your phone, and choose "Add to Home screen" or "Install app".

## Develop

```bash
npm install
npm run dev
npm run build
```

## Build the APK yourself

Needs JDK 17, the Android SDK (build-tools 35, platform android-35) and Python 3 with Pillow.

```bash
npm install
export JAVA_HOME=/path/to/jdk17
export ANDROID_HOME=/path/to/android-sdk
bash scripts/build-apk.sh
```

That produces `questbound.apk`: a small WebView wrapper (android-wrapper/) around the single-file web build, with native reminder notifications. GitHub Actions runs the same script on every push to main and uploads the APK as the `questbound-apk` artifact. Note the CI APK is signed with a fresh debug key, so it will not install over a locally signed build; uninstall first if Android complains.

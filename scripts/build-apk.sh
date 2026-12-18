#!/usr/bin/env bash
# Build the Questbound Android APK from the single-file web build.
# Needs: JDK 17 (JAVA_HOME), Android SDK (ANDROID_HOME) with build-tools 35
# and platform android-35, Python 3 with Pillow, and a debug keystore.
# Env: KEYSTORE (default ./debug.keystore, created if missing), OUT (default questbound.apk)
set -euo pipefail
cd "$(dirname "$0")/.."

BT="$ANDROID_HOME/build-tools/35.0.0"
AJ="$ANDROID_HOME/platforms/android-35/android.jar"
KEYSTORE="${KEYSTORE:-debug.keystore}"
OUT="${OUT:-questbound.apk}"
export PATH="$JAVA_HOME/bin:$PATH"

npm run build
python3 scripts/make-icons.py android-wrapper/res
mkdir -p android-wrapper/assets
cp dist/index.html android-wrapper/assets/index.html

rm -rf build-apk && mkdir -p build-apk/classes build-apk/dex
"$BT/aapt2" compile --dir android-wrapper/res -o build-apk/res.zip
"$BT/aapt2" link -o build-apk/unsigned.apk -I "$AJ" \
  --manifest android-wrapper/AndroidManifest.xml -A android-wrapper/assets build-apk/res.zip
javac -cp "$AJ" -d build-apk/classes android-wrapper/src/com/baltivia/disciplineapp/*.java
"$BT/d8" --lib "$AJ" --output build-apk/dex build-apk/classes/com/baltivia/disciplineapp/*.class
python3 - <<'PY'
import zipfile
zin = zipfile.ZipFile('build-apk/unsigned.apk')
zout = zipfile.ZipFile('build-apk/withdex.apk', 'w', zipfile.ZIP_DEFLATED)
for item in zin.infolist():
    zout.writestr(item, zin.read(item.filename))
zout.write('build-apk/dex/classes.dex', 'classes.dex')
zout.close(); zin.close()
PY
"$BT/zipalign" -f 4 build-apk/withdex.apk build-apk/aligned.apk
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US"
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" build-apk/aligned.apk
"$BT/apksigner" verify "$OUT"
echo "Built $OUT"

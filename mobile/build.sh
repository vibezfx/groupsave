#!/bin/bash
set -euo pipefail
npm install --no-save --legacy-peer-deps @capacitor/core@7 @capacitor/android@7 @capacitor/cli@7
echo "import { registerPlugin } from '@capacitor/core'; (window as any).gsPhonebook = registerPlugin('GroupPhonebook');" > src/native.ts
sed -i "1i import './native';" src/main.tsx
npm run build
test -s dist/app.webmanifest
test -s dist/index.html
printf '{"appId":"ng.groupsave.app","appName":"GroupSave","webDir":"dist"}' > capacitor.config.json
npx cap add android
cp mobile/*.java android/app/src/main/java/ng/groupsave/app/
sed -i '/<manifest /a\    <uses-permission android:name="android.permission.READ_CONTACTS" />\n    <uses-permission android:name="android.permission.WRITE_CONTACTS" />' android/app/src/main/AndroidManifest.xml
sed -i 's/android:allowBackup="true"/android:allowBackup="false"/' android/app/src/main/AndroidManifest.xml
npx cap sync android
cd android
bash gradlew --no-daemon assembleDebug

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const path = 'android/app/src/main/AndroidManifest.xml';
if (!existsSync(path)) { console.log('No AndroidManifest yet, run cap add android first.'); process.exit(0); }
let xml = readFileSync(path, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
];
for (const p of perms) {
  if (!xml.includes(p)) xml = xml.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
}
writeFileSync(path, xml);
console.log('AndroidManifest patched with notification permissions.');

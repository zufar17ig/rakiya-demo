// Builds a standalone Android APK with the JavaScript bundled inside.
// The APK is signed with the public Android debug key so it can be installed
// for testing. That key is not a Play Store upload key and must not be used
// for a store release. No passwords are written to the repo.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const mobileRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(mobileRoot, 'android');
const apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('npx', ['expo', 'prebuild', '--platform', 'android', '--no-install'], mobileRoot);
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
run(gradlew, ['assembleRelease', '--no-daemon'], androidDir);

if (!existsSync(apkPath)) {
  console.error(`APK was not produced at ${apkPath}`);
  process.exit(1);
}
console.log(`APK ready: ${apkPath}`);

import fs from 'node:fs';
import path from 'node:path';

const safeAreaGradle = path.resolve('node_modules/@capacitor-community/safe-area/android/build.gradle');
if (fs.existsSync(safeAreaGradle)) {
  let content = fs.readFileSync(safeAreaGradle, 'utf8');
  content = content
    .replace(/apply plugin:\s*'kotlin-android'\r?\n?/g, '')
    .replace("getDefaultProguardFile('proguard-android.txt')", "getDefaultProguardFile('proguard-android-optimize.txt')");
  fs.writeFileSync(safeAreaGradle, content, 'utf8');
}

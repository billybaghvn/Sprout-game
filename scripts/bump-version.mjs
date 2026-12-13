#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gameRoot = path.resolve(__dirname, '..');

const nextVersion = process.argv[2]?.trim();
const semverMatch = /^(\d+)\.(\d+)\.(\d+)$/.exec(nextVersion ?? '');

if (!semverMatch) {
  console.error('Usage: node scripts/bump-version.mjs <major.minor.patch> (e.g. 1.0.0)');
  process.exit(1);
}

const minor = Number(semverMatch[2]);
const patch = Number(semverMatch[3]);

if (minor >= 100 || patch >= 100) {
  console.error('Error: minor and patch versions must be < 100 to compute Android versionCode.');
  process.exit(1);
}

const releaseDate = new Date().toISOString().slice(0, 10);

// 1. Update package.json
const pkgPath = path.join(gameRoot, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// 2. Update android/app/build.gradle
const gradlePath = path.join(gameRoot, 'android', 'app', 'build.gradle');
let gradleContent = fs.readFileSync(gradlePath, 'utf8');

if (!/versionCode\s+\d+/.test(gradleContent) || !/versionName\s+"[^"]+"/.test(gradleContent)) {
  console.error('Error: Could not locate versionCode or versionName in android/app/build.gradle.');
  process.exit(1);
}

const oldVersionCodeMatch = /versionCode\s+(\d+)/.exec(gradleContent);
if (!oldVersionCodeMatch) {
  console.error('Error: Could not locate current versionCode in android/app/build.gradle.');
  process.exit(1);
}
const oldVersionCode = Number(oldVersionCodeMatch[1]);
const newVersionCode = oldVersionCode + 1;

gradleContent = gradleContent
  .replace(/versionCode\s+\d+/, `versionCode ${newVersionCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
fs.writeFileSync(gradlePath, gradleContent, 'utf8');

// 3. Update RELEASE_LOG.md
const releaseLogPath = path.join(gameRoot, 'RELEASE_LOG.md');
const defaultReleaseLog = `# Release Log — Sprout's Loft (\`Sprout-Studio\`)

> **Language Policy:** **English-only** for all game content, release notes, and public announcements.  
> **Package Path:** \`animation-2d/packages/game/\`

---

## [Unreleased]

---

## \`[dev-baseline]\` v0.x-dev — In Development Baseline

- **Status:** \`dev-baseline\`

---

## \`[launching]\` v${nextVersion} — Official Launch Release (${releaseDate})

- **Status:** \`launching\`

---

## \`[upcoming]\` Post-Launch Roadmap (In Development / Coming Soon)

- **Status:** \`upcoming\`
`;

if (!fs.existsSync(releaseLogPath)) {
  fs.writeFileSync(releaseLogPath, defaultReleaseLog, 'utf8');
} else {
  let logContent = fs.readFileSync(releaseLogPath, 'utf8');
  const unreleasedRegex = /^##\s+\[Unreleased\]\s*$/m;
  if (unreleasedRegex.test(logContent)) {
    logContent = logContent.replace(unreleasedRegex, `## [${nextVersion}] — ${releaseDate}`);
  } else {
    logContent = `${logContent.trimEnd()}\n\n## [${nextVersion}] — ${releaseDate}\n`;
  }
  fs.writeFileSync(releaseLogPath, logContent, 'utf8');
}

console.log(`Bumped Sprout's Loft to v${nextVersion} (Android versionCode ${oldVersionCode} → ${newVersionCode}, date: ${releaseDate}).`);

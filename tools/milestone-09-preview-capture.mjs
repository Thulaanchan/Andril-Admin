import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { join, resolve } from 'node:path';

const BANNER =
  'TEST FIXTURE — Admin milestone-09 preview (synthetic presentation only; not live operational data)';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function milestone09PreviewDirectory(repositoryRoot = resolve(import.meta.dirname, '..')) {
  const dir = resolve(repositoryRoot, '..', '_audit', 'previews', 'milestone-09');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function globalStylesHref(repositoryRoot) {
  const browserDir = resolve(repositoryRoot, 'dist', 'andril-admin', 'browser');
  if (!existsSync(browserDir)) return '';
  const styles = readdirSync(browserDir).find((name) => name.startsWith('styles') && name.endsWith('.css'));
  if (!styles) return '';
  return `<link rel="stylesheet" href="file:///${join(browserDir, styles).replace(/\\/g, '/')}" />`;
}

function buildPreviewHtml({ hostHtml, styles, repositoryRoot }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${globalStylesHref(repositoryRoot)}
  ${styles}
  <style>
    body { margin: 0; background: #f3f6f7; color: #102a33; }
    .m9-fixture-banner {
      background: #fef3c7;
      border-bottom: 1px solid #fcd34d;
      padding: 10px 16px;
      font: 12px/1.4 system-ui, sans-serif;
      text-align: center;
    }
    .m9-host { padding: 16px; min-height: calc(100vh - 48px); box-sizing: border-box; }
  </style>
</head>
<body>
  <div class="m9-fixture-banner">${BANNER}</div>
  <div class="m9-host">${hostHtml}</div>
</body>
</html>`;
}

function resolveEdgeExecutable() {
  const edgeCandidates = [
    process.env['ProgramFiles(x86)'] &&
      join(process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ].filter(Boolean);
  const edge = edgeCandidates.find((candidate) => existsSync(candidate));
  if (!edge) {
    throw new Error('Microsoft Edge is required for milestone-09 preview capture.');
  }
  return edge;
}

async function waitForReadableFile(path, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      if (!existsSync(path)) {
        await delay(100);
        continue;
      }
      return readFileSync(path);
    } catch (error) {
      lastError = error;
      if (error && typeof error === 'object' && 'code' in error && error.code === 'EBUSY') {
        await delay(100);
        continue;
      }
      throw error;
    }
  }
  throw lastError ?? new Error(`Timed out waiting for preview file: ${path}`);
}

export function validatePngFile(pngPath, { width, height } = {}) {
  const bytes = readFileSync(pngPath);
  if (bytes.length < 1024) {
    throw new Error(`Preview capture produced an unexpectedly small image: ${pngPath}`);
  }
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error(`Preview file is not a PNG: ${pngPath}`);
  }
  if (width !== undefined && height !== undefined && bytes.length >= 24) {
    const chunkLength = bytes.readUInt32BE(8);
    const chunkType = bytes.subarray(12, 16).toString('ascii');
    if (chunkType === 'IHDR' && chunkLength >= 8) {
      const imageWidth = bytes.readUInt32BE(16);
      const imageHeight = bytes.readUInt32BE(20);
      if (imageWidth !== width || imageHeight !== height) {
        throw new Error(
          `PNG dimensions ${imageWidth}x${imageHeight} do not match expected ${width}x${height}: ${pngPath}`,
        );
      }
    }
  }
  return bytes;
}

export function assertExpectedPreviewSet(repositoryRoot, expectedFiles) {
  const outDir = milestone09PreviewDirectory(repositoryRoot);
  const missing = [];
  for (const fileName of expectedFiles) {
    const pngPath = join(outDir, fileName);
    if (!existsSync(pngPath)) {
      missing.push(fileName);
      continue;
    }
    validatePngFile(pngPath, { width: 1280, height: 900 });
    const tagPath = join(outDir, `${fileName}.capture.json`);
    if (!existsSync(tagPath)) {
      throw new Error(`Missing capture metadata for ${fileName} (expected ${tagPath})`);
    }
    const meta = JSON.parse(readFileSync(tagPath, 'utf8'));
    const capturedAt = Date.parse(meta.capturedAt ?? '');
    if (!Number.isFinite(capturedAt)) {
      throw new Error(`Invalid capture metadata for ${fileName}`);
    }
    const ageMs = Date.now() - capturedAt;
    if (ageMs > 15 * 60_000) {
      throw new Error(`Preview file was not refreshed by the current capture run: ${fileName}`);
    }
  }
  if (missing.length) {
    throw new Error(`Missing milestone-09 preview PNGs: ${missing.join(', ')}`);
  }
}

export function captureAdminPreview({ hostHtml, styles = '', fileName, repositoryRoot }) {
  const root = repositoryRoot ?? resolve(import.meta.dirname, '..');
  const outDir = milestone09PreviewDirectory(root);
  const runTag = new Date().toISOString().replace(/[:.]/g, '-');
  const stagingDir = join(outDir, '.staging', runTag);
  mkdirSync(stagingDir, { recursive: true });
  const htmlName = fileName.replace(/\.png$/i, '.html');
  const htmlPath = join(stagingDir, htmlName);
  const stagingPng = join(stagingDir, fileName);
  const pngPath = join(outDir, fileName);
  writeFileSync(htmlPath, buildPreviewHtml({ hostHtml, styles, repositoryRoot: root }), 'utf8');
  const htmlFileUrl = `file:///${encodeURI(htmlPath.replace(/\\/g, '/'))}`;
  const edge = resolveEdgeExecutable();
  const child = spawnSync(
    edge,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--window-size=1280,900`,
      `--screenshot=${stagingPng}`,
      htmlFileUrl,
    ],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120_000,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    },
  );
  if (child.error) {
    throw new Error(`Edge screenshot process failed for ${fileName}: ${child.error.message}`);
  }
  if (child.status !== 0) {
    const detail = [child.stderr, child.stdout].filter(Boolean).join('\n').trim();
    throw new Error(
      `Edge screenshot exited ${child.status ?? 'unknown'} for ${fileName}${detail ? ` — ${detail}` : ''}`,
    );
  }
  try {
    validatePngFile(stagingPng, { width: 1280, height: 900 });
    renameSync(stagingPng, pngPath);
    writeFileSync(
      join(outDir, `${fileName}.capture.json`),
      JSON.stringify({ runTag, capturedAt: new Date().toISOString(), fileName }, null, 0),
      'utf8',
    );
  } finally {
    try {
      rmSync(stagingDir, { recursive: true, force: true });
    } catch {
      /* best-effort staging cleanup */
    }
  }
  return pngPath;
}

export async function captureAdminPreviewAsync(args) {
  const pngPath = captureAdminPreview(args);
  await waitForReadableFile(pngPath);
  validatePngFile(pngPath, { width: 1280, height: 900 });
  return pngPath;
}
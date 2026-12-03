import { lstat, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { audioBasenameSchema } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { lessonWords } from './lesson-words.js';

const MAX_MP3_BYTES = 256 * 1024;
const MAX_PCM_BYTES = 4 * 1024 * 1024;
const MAX_STDERR_BYTES = 16 * 1024;
const DECODE_TIMEOUT_MS = 5_000;
const DECODE_CACHE_LIMIT = 256;
const MAX_CONCURRENT_DECODES = 4;
// Replace these exact pinned Piper clips for every atom that references them.
const piperVoice = '820d64ac16048fbcf38dd0823d37fab5f5e0c2bd71b01ca5a50f553fac19e746';
const recordedClips = new Map(['yi1', 'er4', 'san1'].map((reading) => [
  `syllable_${reading}_${piperVoice}`,
  fileURLToPath(new URL(`./recordings/${reading}.mp3`, import.meta.url)),
]));
const dialogueClips = new Set(
  Object.entries(lessonWords).flatMap(([chapter, words]) =>
    ['01', '02', '03', '04', '05', '06', ...words.map((word) => word.id)].map((line) => chapter + '-' + line)),
);
export function lessonDialogueBasename(id: string): string | null {
  const match = /^dialogue:([a-z0-9-]+):([0-9]{2})$/.exec(id);
  if (!match) return null;
  const basename = match[1] + '-' + match[2];
  return dialogueClips.has(basename) ? basename : null;
}

for (const basename of dialogueClips) {
  recordedClips.set(basename, fileURLToPath(new URL(`./recordings/${basename}.mp3`, import.meta.url)));
}
const decodeCache = new Map<string, Promise<boolean>>();
const decodeWaiters: Array<() => void> = [];
let activeDecodes = 0;

function acquireDecodeSlot(): Promise<void> {
  if (activeDecodes < MAX_CONCURRENT_DECODES) {
    activeDecodes += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => decodeWaiters.push(resolve));
}

function releaseDecodeSlot(): void {
  const next = decodeWaiters.shift();
  if (next === undefined) activeDecodes -= 1;
  else next();
}

/** Validate complete MPEG Layer III frame boundaries, including optional ID3 tags. */
function hasCompleteMp3Frames(bytes: Buffer): boolean {
  if (bytes.length < 64 || bytes.length > MAX_MP3_BYTES) return false;
  let offset = 0;
  if (bytes.toString('ascii', 0, 3) === 'ID3') {
    if (bytes.length < 10 || bytes[6]! >= 128 || bytes[7]! >= 128
      || bytes[8]! >= 128 || bytes[9]! >= 128) return false;
    const tagSize = (bytes[6]! << 21) | (bytes[7]! << 14) | (bytes[8]! << 7) | bytes[9]!;
    offset = 10 + tagSize + ((bytes[5]! & 0x10) !== 0 ? 10 : 0);
  }

  let frames = 0;
  while (offset + 4 <= bytes.length) {
    if (bytes.length - offset === 128 && bytes.toString('ascii', offset, offset + 3) === 'TAG') {
      offset += 128;
      break;
    }
    const b0 = bytes[offset]!;
    const b1 = bytes[offset + 1]!;
    const b2 = bytes[offset + 2]!;
    if (b0 !== 0xff || (b1 & 0xe0) !== 0xe0) return false;
    const version = (b1 >> 3) & 3;
    if (version === 1 || ((b1 >> 1) & 3) !== 1) return false;
    const bitrateIndex = (b2 >> 4) & 15;
    const sampleIndex = (b2 >> 2) & 3;
    if (bitrateIndex === 0 || bitrateIndex === 15 || sampleIndex === 3) return false;
    const bitrate = (version === 3
      ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
      : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[bitrateIndex]!;
    const sampleRate = [44100, 48000, 32000][sampleIndex]! / (version === 3 ? 1 : version === 2 ? 2 : 4);
    const frameSize = Math.floor((version === 3 ? 144 : 72) * bitrate * 1000 / sampleRate)
      + ((b2 >> 1) & 1);
    if (frameSize < 4 || offset + frameSize > bytes.length) return false;
    offset += frameSize;
    frames += 1;
  }
  return frames >= 2 && offset === bytes.length;
}

/** Decode the exact bytes that will be served, with no shell or temporary file. */
async function decodeMp3(bytes: Buffer, ffmpegPath: string): Promise<boolean> {
  await acquireDecodeSlot();
  try {
    return await runDecoder(bytes, ffmpegPath);
  } finally {
    releaseDecodeSlot();
  }
}

function runDecoder(bytes: Buffer, ffmpegPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(ffmpegPath, [
      '-nostdin', '-hide_banner', '-loglevel', 'error', '-xerror',
      '-i', 'pipe:0', '-f', 's16le', '-acodec', 'pcm_s16le', 'pipe:1',
    ], { stdio: ['pipe', 'pipe', 'pipe'] });
    let pcmBytes = 0;
    let stderrBytes = 0;
    let exceeded = false;
    let settled = false;
    const finish = (valid: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(valid);
    };
    const timer = setTimeout(() => {
      exceeded = true;
      child.kill();
    }, DECODE_TIMEOUT_MS);
    child.stdout.on('data', (chunk: Buffer) => {
      pcmBytes += chunk.length;
      if (pcmBytes > MAX_PCM_BYTES) {
        exceeded = true;
        child.kill();
      }
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderrBytes += chunk.length;
      if (stderrBytes > MAX_STDERR_BYTES) {
        exceeded = true;
        child.kill();
      }
    });
    child.on('error', () => finish(false));
    child.on('close', (code) => finish(!exceeded && code === 0 && pcmBytes > 0 && stderrBytes === 0));
    child.stdin.on('error', () => {});
    child.stdin.end(bytes);
  });
}

function decodedMp3(bytes: Buffer, ffmpegPath: string): Promise<boolean> {
  const digest = createHash('sha256').update(bytes).digest('hex');
  const key = `${ffmpegPath}:${digest}`;
  const cached = decodeCache.get(key);
  if (cached !== undefined) return cached;
  const result = decodeMp3(bytes, ffmpegPath);
  decodeCache.set(key, result);
  if (decodeCache.size > DECODE_CACHE_LIMIT) {
    const oldest = decodeCache.keys().next().value;
    if (oldest !== undefined) decodeCache.delete(oldest);
  }
  return result;
}

/** Shared media availability check for routes, session views, and hearing eligibility. */
export async function readUsableAudio(
  audioBasename: string | null,
  audioDir: string | undefined,
): Promise<Buffer | null> {
  if (audioBasename === null || !audioBasenameSchema.safeParse(audioBasename).success) return null;
  const path = recordedClips.get(audioBasename) ?? (audioDir ? join(audioDir, `${audioBasename}.mp3`) : null);
  if (path === null) return null;
  try {
    const file = await lstat(path);
    if (!file.isFile() || file.size < 64 || file.size > MAX_MP3_BYTES) return null;
    const bytes = await readFile(path);
    if (!hasCompleteMp3Frames(bytes)) return null;
    const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
    return await decodedMp3(bytes, ffmpegPath) ? bytes : null;
  } catch (error) {
    if (error !== null && typeof error === 'object' && 'code' in error
      && ['ENOENT', 'ENOTDIR', 'EACCES'].includes(String(error.code))) return null;
    throw error;
  }
}

export async function hasUsableAudio(
  audioBasename: string | null,
  audioDir: string | undefined,
): Promise<boolean> {
  return (await readUsableAudio(audioBasename, audioDir)) !== null;
}

export function registerMediaRoutes(app: FastifyInstance, db: Db, audioDir: string | undefined): void {
  app.get('/media/:atomId', async (request, reply) => {
    const { atomId } = request.params as { atomId: string };
    const basename = atomId.startsWith('dialogue:') ? lessonDialogueBasename(atomId)
      : (await db.atom.findUnique({ where: { id: atomId }, select: { audioBasename: true } }))?.audioBasename ?? null;
    const bytes = await readUsableAudio(basename, audioDir);
    if (bytes === null) return reply.code(404).send({ error: 'media_not_found' });
    return reply.type('audio/mpeg').send(Readable.from(bytes));
  });
}

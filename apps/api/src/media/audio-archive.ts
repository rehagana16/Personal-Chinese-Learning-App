import { mkdir, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { audioBasenameSchema } from '@app/contracts';

const BLOCK_SIZE = 512;
const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;
const MAX_TAR_BYTES = 200 * 1024 * 1024;
const MIN_MP3_BYTES = 64;
const MAX_MP3_BYTES = 256 * 1024;
const FETCH_TIMEOUT_MS = 60_000;

export interface HydrateAudioOptions {
  audioDir?: string;
  archiveUrl?: string;
  archiveToken?: string;
  fetchImpl?: typeof fetch;
}

export interface HydrateAudioResult {
  hydrated: boolean;
  extracted: number;
}

function readString(buffer: Buffer, start: number, length: number): string {
  const slice = buffer.subarray(start, start + length);
  const zeroIndex = slice.indexOf(0);
  return (zeroIndex === -1 ? slice : slice.subarray(0, zeroIndex)).toString('utf8');
}

function isZeroBlock(buffer: Buffer, offset: number): boolean {
  for (let i = 0; i < BLOCK_SIZE; i += 1) {
    if (buffer[offset + i] !== 0) return false;
  }
  return true;
}

function parseTarSize(header: Buffer): number {
  const first = header[124]!;
  if ((first & 0x80) !== 0) {
    let size = 0;
    for (let i = 125; i < 136; i += 1) {
      size = size * 256 + header[i]!;
    }
    return size;
  }
  const raw = readString(header, 124, 12).trim();
  if (raw.length === 0) return 0;
  const parsed = Number.parseInt(raw, 8);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid tar entry size: ${raw}`);
  }
  return parsed;
}

function parsePaxPath(payload: Buffer): string | null {
  const text = payload.toString('utf8');
  let offset = 0;
  while (offset < text.length) {
    const space = text.indexOf(' ', offset);
    if (space === -1) break;
    const len = Number.parseInt(text.slice(offset, space), 10);
    if (!Number.isSafeInteger(len) || len <= 0) break;
    const record = text.slice(space + 1, offset + len).replace(/\n$/, '');
    if (record.startsWith('path=')) {
      return record.slice('path='.length);
    }
    offset += len;
  }
  return null;
}

function extractValidatedMp3Entries(tar: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  let offset = 0;
  let gnuLongName: string | null = null;
  let paxPath: string | null = null;

  while (offset + BLOCK_SIZE <= tar.length) {
    if (isZeroBlock(tar, offset)) break;

    const header = tar.subarray(offset, offset + BLOCK_SIZE);
    offset += BLOCK_SIZE;

    const size = parseTarSize(header);
    const dataEnd = offset + size;
    if (dataEnd > tar.length) {
      throw new Error('Truncated tar archive');
    }

    const payload = tar.subarray(offset, dataEnd);
    const paddedBlocks = Math.ceil(size / BLOCK_SIZE) * BLOCK_SIZE;
    offset += paddedBlocks;

    const typeFlag = header[156] === 0 ? '0' : String.fromCharCode(header[156]!);
    if (typeFlag === 'L') {
      gnuLongName = payload.toString('utf8').replace(/\0+$/, '');
      continue;
    }
    if (typeFlag === 'x') {
      paxPath = parsePaxPath(payload);
      continue;
    }

    const prefix = readString(header, 345, 155);
    const baseName = readString(header, 0, 100);
    const fullName = paxPath ?? gnuLongName ?? (prefix ? `${prefix}/${baseName}` : baseName);
    gnuLongName = null;
    paxPath = null;

    if (typeFlag !== '0') continue;
    if (size < MIN_MP3_BYTES || size > MAX_MP3_BYTES) continue;

    const normalized = fullName.replaceAll('\\', '/');
    const segment = normalized.slice(normalized.lastIndexOf('/') + 1);
    if (!segment.endsWith('.mp3') || segment.startsWith('.')) continue;

    const audioBasename = segment.slice(0, -'.mp3'.length);
    if (!audioBasenameSchema.safeParse(audioBasename).success) continue;

    files.set(audioBasename, Buffer.from(payload));
  }

  return files;
}

async function readResponseWithLimit(response: Response, maxBytes: number): Promise<Buffer> {
  if (!response.body) {
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > maxBytes) throw new Error('Audio archive exceeds maximum allowed size');
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Audio archive exceeds maximum allowed size');
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks, total);
}

export async function hydrateAudioArchive(options: HydrateAudioOptions): Promise<HydrateAudioResult> {
  const audioDir = options.audioDir?.trim();
  const archiveUrl = options.archiveUrl?.trim();
  if (!audioDir || !archiveUrl) return { hydrated: false, extracted: 0 };

  await mkdir(audioDir, { recursive: true });
  const existing = await readdir(audioDir);
  if (existing.some((entry) => entry.endsWith('.mp3'))) {
    return { hydrated: false, extracted: 0 };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = { Accept: 'application/octet-stream' };
  const token = options.archiveToken?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetchImpl(archiveUrl, {
    headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch audio archive: HTTP ${response.status}`);
  }

  const compressed = await readResponseWithLimit(response, MAX_ARCHIVE_BYTES);
  const tar = gunzipSync(compressed, { maxOutputLength: MAX_TAR_BYTES });
  const entries = extractValidatedMp3Entries(tar);

  let extracted = 0;
  for (const [basename, bytes] of entries) {
    const tempPath = join(audioDir, `.${basename}.mp3.tmp`);
    const finalPath = join(audioDir, `${basename}.mp3`);
    await writeFile(tempPath, bytes);
    await rename(tempPath, finalPath);
    extracted += 1;
  }

  return { hydrated: true, extracted };
}

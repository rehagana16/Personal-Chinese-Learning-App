import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { audioBasenameSchema } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';

/** Validate complete MPEG Layer III frame boundaries, including optional ID3 tags. */
function isMp3(bytes: Buffer): boolean {
  if (bytes.length < 64) return false;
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

/** Shared media availability check for routes, session views, and hearing eligibility. */
export async function readUsableAudio(
  audioBasename: string | null,
  audioDir: string | undefined,
): Promise<Buffer | null> {
  if (audioDir === undefined || !audioDir || !audioBasenameSchema.safeParse(audioBasename).success) {
    return null;
  }
  const path = join(audioDir, `${audioBasename}.mp3`);
  try {
    if (!(await lstat(path)).isFile()) return null;
    const bytes = await readFile(path);
    return isMp3(bytes) ? bytes : null;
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
    const atom = await db.atom.findUnique({ where: { id: atomId }, select: { audioBasename: true } });
    const bytes = await readUsableAudio(atom?.audioBasename ?? null, audioDir);
    if (bytes === null) return reply.code(404).send({ error: 'media_not_found' });
    return reply.type('audio/mpeg').send(Readable.from(bytes));
  });
}

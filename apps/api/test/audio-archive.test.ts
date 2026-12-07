import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hydrateAudioArchive } from '../src/media/audio-archive.js';

const dirs: string[] = [];

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'chinese-audio-archive-'));
  dirs.push(dir);
  return dir;
}

function tarBlock(name: string, payload: Buffer, typeFlag = '0', prefix = ''): Buffer {
  const header = Buffer.alloc(512, 0);
  header.write(name, 0, 100, 'utf8');
  header.write('0000644\0', 100, 8, 'ascii');
  header.write('0000000\0', 108, 8, 'ascii');
  header.write('0000000\0', 116, 8, 'ascii');
  header.write(`${payload.length.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii');
  header.write('00000000000\0', 136, 12, 'ascii');
  header.write('        ', 148, 8, 'ascii');
  header.write(typeFlag, 156, 1, 'ascii');
  header.write('ustar\0', 257, 6, 'ascii');
  header.write('00', 263, 2, 'ascii');
  if (prefix) header.write(prefix, 345, 155, 'utf8');

  let sum = 0;
  for (let i = 0; i < 512; i += 1) sum += header[i]!;
  header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');

  const padding = (512 - (payload.length % 512)) % 512;
  return Buffer.concat([header, payload, Buffer.alloc(padding, 0)]);
}

function buildTarGz(entries: Array<{ name: string; content: Buffer; longName?: boolean }>): Buffer {
  const blocks: Buffer[] = [];
  for (const entry of entries) {
    if (entry.longName) {
      blocks.push(tarBlock('././@LongLink', Buffer.from(`${entry.name}\0`, 'utf8'), 'L'));
      blocks.push(tarBlock(entry.name.slice(0, 99), entry.content, '0'));
    } else {
      blocks.push(tarBlock(entry.name, entry.content, '0'));
    }
  }
  blocks.push(Buffer.alloc(1024, 0));
  return gzipSync(Buffer.concat(blocks));
}

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('hydrateAudioArchive', () => {
  it('is a no-op when archiveUrl or audioDir is unset', async () => {
    const fetchMock = vi.fn();
    expect(await hydrateAudioArchive({ audioDir: undefined, archiveUrl: 'https://example.com/a.tar.gz', fetchImpl: fetchMock }))
      .toEqual({ hydrated: false, extracted: 0 });
    expect(await hydrateAudioArchive({ audioDir: '/tmp/unused', archiveUrl: '', fetchImpl: fetchMock }))
      .toEqual({ hydrated: false, extracted: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('extracts valid mp3 clips (including GNU LongLink names) and skips unsafe or junk entries', async () => {
    const dir = await tempDir();
    const validClipA = Buffer.alloc(128, 0xaa);
    const validClipB = Buffer.alloc(192, 0xbb);
    const longBasename = 'syllable_zhuang4_820d64ac16048fbcf38dd0823d37fab5f5e0c2bd71b01ca5a50f553fac19e746';
    const archive = buildTarGz([
      { name: 'audio-export/syllable_ma1_hash.mp3', content: validClipA },
      { name: `very-long-nested-folder-name/audio-export/${longBasename}.mp3`, content: validClipB, longName: true },
      { name: 'audio-export/._syllable_ma1_hash.mp3', content: validClipA },
      { name: '../../evil-file.txt', content: validClipA },
      { name: 'audio-export/bad name with spaces.mp3', content: validClipA },
      { name: 'audio-export/too_small.mp3', content: Buffer.from('tiny') },
    ]);

    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array(archive), { status: 200 }));
    const result = await hydrateAudioArchive({
      audioDir: dir,
      archiveUrl: 'https://example.com/audio.tar.gz',
      archiveToken: 'ghp_secret',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(result).toEqual({ hydrated: true, extracted: 2 });
    expect(fetchMock).toHaveBeenCalledWith('https://example.com/audio.tar.gz', expect.objectContaining({
      headers: {
        Accept: 'application/octet-stream',
        Authorization: 'Bearer ghp_secret',
      },
    }));

    const files = (await readdir(dir)).sort();
    expect(files).toEqual(['syllable_ma1_hash.mp3', `${longBasename}.mp3`]);
    expect(await readFile(join(dir, 'syllable_ma1_hash.mp3'))).toEqual(validClipA);
    expect(await readFile(join(dir, `${longBasename}.mp3`))).toEqual(validClipB);

    // Calling again skips network fetch once clips exist.
    const second = await hydrateAudioArchive({
      audioDir: dir,
      archiveUrl: 'https://example.com/audio.tar.gz',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(second).toEqual({ hydrated: false, extracted: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('skips hydration when audioDir already contains an mp3 file', async () => {
    const dir = await tempDir();
    await writeFile(join(dir, 'existing.mp3'), Buffer.alloc(128, 1));
    const fetchMock = vi.fn();

    const result = await hydrateAudioArchive({
      audioDir: dir,
      archiveUrl: 'https://example.com/audio.tar.gz',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(result).toEqual({ hydrated: false, extracted: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when the remote archive responds with an HTTP error', async () => {
    const dir = await tempDir();
    const fetchMock = vi.fn().mockResolvedValue(new Response('not found', { status: 404 }));

    await expect(hydrateAudioArchive({
      audioDir: dir,
      archiveUrl: 'https://example.com/missing.tar.gz',
      fetchImpl: fetchMock as unknown as typeof fetch,
    })).rejects.toThrow('HTTP 404');
  });
});

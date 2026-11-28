import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { hasUsableAudio } from '../src/media/routes.js';
import { testDb } from './db-helper.js';

const dirs: string[] = [];
const basename = 'syllable_xiang3_voicehash';

async function audioDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'chinese-media-test-'));
  dirs.push(dir);
  return dir;
}

// Generate a short valid clip at test time; no generated audio is committed.
function mp3(): Buffer {
  return execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.25',
    '-ar', '22050', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '160k',
    '-f', 'mp3', 'pipe:1',
  ], { maxBuffer: 1024 * 1024 });
}

// Complete frames with illegal compressed side information; FFmpeg cannot decode them.
function invalidPayloadMp3(): Buffer {
  const frame = Buffer.alloc(417, 0xff);
  frame.set([0xff, 0xfb, 0x90, 0x64]);
  return Buffer.concat([frame, frame]);
}

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('GET /media/:atomId', () => {
  it('serves the sourced recordings through the existing exact-number IDs', async () => {
    const dir = await audioDir();
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, audioDir: dir });
    const voiceHash = '820d64ac16048fbcf38dd0823d37fab5f5e0c2bd71b01ca5a50f553fac19e746';
    for (const [reading, form, characterId] of [
      ['yi1', '一', 'character:u4e00'], ['er4', '二', 'character:u4e8c'], ['san1', '三', 'character:u4e09'],
    ] as const) {
      const audioBasename = `syllable_${reading}_${voiceHash}`;
      const syllableId = 'syllable:' + reading;
      for (const [id, kind, track] of [[syllableId, 'syllable', 'pinyin'], [characterId, 'character', 'hanzi']] as const) {
        await testDb.atom.create({ data: { id, kind, track, form, label: form, pinyin: reading, audioBasename } });
      }
      await writeFile(join(dir, audioBasename + '.mp3'), mp3());
      const recording = await readFile(new URL(`../src/media/recordings/${reading}.mp3`, import.meta.url));
      for (const id of [syllableId, characterId]) {
        const response = await app.inject({ method: 'GET', url: '/media/' + encodeURIComponent(id) });
        expect(response.statusCode).toBe(200);
        expect(response.rawPayload).toEqual(recording);
      }
    }
    await app.close();
  });

  it('accepts MPEG-2 Layer III high-bitrate frames used by the pinned voice', async () => {
    const dir = await audioDir();
    await writeFile(join(dir, 'mpeg2.mp3'), mp3());

    expect(await hasUsableAudio('mpeg2', dir)).toBe(true);
  });

  it('rejects complete frame headers with undecodable compressed payloads', async () => {
    await loadFixture(testDb);
    const dir = await audioDir();
    await writeFile(join(dir, `${basename}.mp3`), invalidPayloadMp3());
    await testDb.atom.update({ where: { id: 'syllable:xiang3' }, data: { audioBasename: basename } });
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, audioDir: dir });

    expect(await hasUsableAudio(basename, dir)).toBe(false);
    expect((await app.inject({ method: 'GET', url: '/media/syllable%3Axiang3' })).statusCode).toBe(404);
  });

  it('serves a declared existing clip with MP3 content type', async () => {
    await loadFixture(testDb);
    const dir = await audioDir();
    const clip = mp3();
    await writeFile(join(dir, `${basename}.mp3`), clip);
    await testDb.atom.update({ where: { id: 'syllable:xiang3' }, data: { audioBasename: basename } });

    const response = await buildApp({ db: testDb, userId: DEFAULT_USER_ID, audioDir: dir })
      .inject({ method: 'GET', url: '/media/syllable%3Axiang3' });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('audio/mpeg');
    expect(response.rawPayload).toEqual(clip);
  });

  it('rejects missing, corrupt, undeclared, unknown, and traversal targets', async () => {
    await loadFixture(testDb);
    const dir = await audioDir();
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, audioDir: dir });
    await writeFile(join(dir, `${basename}.mp3`), mp3());
    const atom = 'syllable:xiang3';

    // Disk presence alone cannot make a fixture atom available.
    expect((await app.inject({ method: 'GET', url: `/media/${encodeURIComponent(atom)}` })).statusCode).toBe(404);
    await testDb.atom.update({ where: { id: atom }, data: { audioBasename: basename } });
    expect((await app.inject({ method: 'GET', url: '/media/character%3Anope' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/media/%2E%2E%2Fsecrets' })).statusCode).toBe(404);

    await rm(join(dir, `${basename}.mp3`));
    expect((await app.inject({ method: 'GET', url: `/media/${encodeURIComponent(atom)}` })).statusCode).toBe(404);
    await writeFile(join(dir, `${basename}.mp3`), Buffer.from('not an MP3'));
    expect((await app.inject({ method: 'GET', url: `/media/${encodeURIComponent(atom)}` })).statusCode).toBe(404);
    await writeFile(join(dir, `${basename}.mp3`), mp3().subarray(0, 500));
    expect((await app.inject({ method: 'GET', url: `/media/${encodeURIComponent(atom)}` })).statusCode).toBe(404);
  });

  it('adds session URLs only while declared clips remain usable', async () => {
    await loadFixture(testDb);
    const dir = await audioDir();
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, audioDir: dir,
      now: () => new Date('2026-09-19T10:00:00.000Z') });
    const atom = 'stroke:heng';
    const clipName = 'stroke_heng_reference';
    await writeFile(join(dir, `${clipName}.mp3`), mp3());

    const fixtureSession = (await app.inject({ method: 'POST', url: '/sessions' })).json();
    expect(fixtureSession.reps.some((rep: { atom: { id: string } }) => rep.atom.id === atom)).toBe(true);
    expect(fixtureSession.reps.every((rep: { audioUrl?: string | null }) => rep.audioUrl === null)).toBe(true);
    await testDb.atom.update({ where: { id: atom }, data: { audioBasename: clipName } });
    const resumed = (await app.inject({ method: 'GET', url: '/sessions/current' })).json();
    expect(resumed.reps.filter((rep: { atom: { id: string } }) => rep.atom.id === atom)
      .every((rep: { audioUrl: string | null }) => rep.audioUrl === '/media/stroke%3Aheng')).toBe(true);

    await writeFile(join(dir, `${clipName}.mp3`), Buffer.from('corrupt'));
    const vanished = (await app.inject({ method: 'GET', url: '/sessions/current' })).json();
    expect(vanished.reps.filter((rep: { atom: { id: string } }) => rep.atom.id === atom)
      .every((rep: { audioUrl: string | null }) => rep.audioUrl === null)).toBe(true);
  });
});

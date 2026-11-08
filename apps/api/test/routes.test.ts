import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

function app() {
  return buildApp({ db: testDb, userId: DEFAULT_USER_ID });
}

async function master(atomId: string, skill: string) {
  await testDb.reviewState.create({
    data: { userId: DEFAULT_USER_ID, atomId, skill, verifiedSuccesses: 2, intervalDays: 1 },
  });
}

describe('GET /health', () => {
  it('reports ok when the database answers', async () => {
    const response = await app().inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });
});

describe('GET /atoms/:id', () => {
  it('returns a root atom as unlocked with no parts', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms/stroke:heng' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      atom: { id: 'stroke:heng', kind: 'stroke' },
      unlocked: true,
      parts: [],
    });
  });

  it('returns a character as locked, with its parts and their mastery flags', async () => {
    await loadFixture(testDb);
    await master('component:ri', 'recognize');

    const response = await app().inject({ method: 'GET', url: '/atoms/character:ming' });
    const body = response.json();

    expect(body.unlocked).toBe(false);
    expect(body.parts).toHaveLength(2);
    expect(body.parts[0]).toMatchObject({
      atom: { id: 'component:ri' },
      slotIndex: 0,
      layout: 'left-right',
      mastered: false,
    });
  });

  it('flips to unlocked once every part is mastered at every required skill', async () => {
    await loadFixture(testDb);
    await master('component:ri', 'recognize');
    await master('component:ri', 'write');
    await master('component:yue', 'recognize');
    await master('component:yue', 'write');

    const response = await app().inject({ method: 'GET', url: '/atoms/character:ming' });

    expect(response.json().unlocked).toBe(true);
  });

  it('returns the stored other readings of a character', async () => {
    await loadFixture(testDb);
    const otherReadings = [{ pinyin: 'ming4', form: 'mìng', meaning: 'test sense' }];
    await testDb.atom.update({ where: { id: 'character:ming' }, data: { otherReadings } });

    const response = await app().inject({ method: 'GET', url: '/atoms/character:ming' });

    expect(response.statusCode).toBe(200);
    expect(response.json().otherReadings).toEqual(otherReadings);
    expect(response.json().atom).not.toHaveProperty('otherReadings');
  });

  it('returns no other readings when the column is empty', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms/character:ming' });

    expect(response.json().otherReadings).toEqual([]);
  });

  it('returns 404 for an unknown atom', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms/character:nope' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: 'atom_not_found' });
  });
});

describe('GET /atoms', () => {
  it('returns only unlocked atoms when asked, which for a fresh profile is the roots', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms?status=unlocked' });
    const ids = response.json().atoms.map((entry: { atom: { id: string } }) => entry.atom.id);

    expect(ids.sort()).toEqual(
      ['final:iang', 'initial:x', 'stroke:heng', 'stroke:pie', 'stroke:shu', 'tone:2', 'tone:3'].sort(),
    );
  });

  it('returns only locked atoms when asked', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms?status=locked' });
    const ids = response.json().atoms.map((entry: { atom: { id: string } }) => entry.atom.id);

    expect(ids.sort()).toEqual(
      ['character:ming', 'component:ri', 'component:yue', 'syllable:xiang3'].sort(),
    );
  });

  it('returns every atom by default', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms' });

    expect(response.json().atoms).toHaveLength(11);
  });

  it('rejects an unknown status with 400', async () => {
    const response = await app().inject({ method: 'GET', url: '/atoms?status=maybe' });

    expect(response.statusCode).toBe(400);
  });
});

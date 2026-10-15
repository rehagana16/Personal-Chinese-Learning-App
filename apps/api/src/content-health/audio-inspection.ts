import { lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { audioBasenameSchema, type AtomSummary, type AudioHealthPage,
  type AudioInspectionStatus } from '@app/contracts';

const MAX_MP3_BYTES = 256 * 1024;
const MAX_CONCURRENT_INSPECTIONS = 4;
const waiters: Array<() => void> = [];
let activeInspections = 0;

async function acquire(): Promise<void> {
  if (activeInspections < MAX_CONCURRENT_INSPECTIONS) {
    activeInspections += 1;
    return;
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
}

function release(): void {
  const next = waiters.shift();
  if (next === undefined) activeInspections -= 1;
  else next();
}

async function inspectFile(basename: string, audioDir: string): Promise<AudioInspectionStatus> {
  await acquire();
  try {
    const file = await lstat(join(audioDir, `${basename}.mp3`));
    return file.isFile() && file.size >= 64 && file.size <= MAX_MP3_BYTES
      ? 'present-unverified' : 'invalid-file';
  } catch (error) {
    if (error !== null && typeof error === 'object' && 'code' in error
      && error.code === 'ENOENT') return 'missing';
    return 'inspection-unavailable';
  } finally {
    release();
  }
}

export async function inspectAudioPage(
  atoms: readonly { atom: AtomSummary; audioBasename: string | null }[],
  audioDir?: string,
): Promise<{ items: AudioHealthPage['items']; inspection: AudioHealthPage['inspection'] }> {
  if (atoms.length > 50) throw new RangeError('audio page exceeds 50 atoms');
  const basenames = new Set(atoms.flatMap(({ audioBasename }) =>
    audioBasenameSchema.safeParse(audioBasename).success ? [audioBasename!] : []));
  const statuses = new Map<string, AudioInspectionStatus>();
  await Promise.all([...basenames].map(async (basename) => {
    statuses.set(basename, audioDir ? await inspectFile(basename, audioDir) : 'inspection-unavailable');
  }));
  const items = atoms.map(({ atom, audioBasename }) => {
    if (audioBasename === null || audioBasename.trim() === '') {
      return { atom, status: 'unmapped' as const };
    }
    if (!audioBasenameSchema.safeParse(audioBasename).success) {
      return { atom, status: 'unsafe-mapping' as const };
    }
    return { atom, status: statuses.get(audioBasename)! };
  });
  const unavailableFiles = [...statuses.values()]
    .filter((status) => status === 'inspection-unavailable').length;
  return { items, inspection: {
    distinctFiles: basenames.size,
    inspectedFiles: basenames.size - unavailableFiles,
    unavailableFiles,
  } };
}

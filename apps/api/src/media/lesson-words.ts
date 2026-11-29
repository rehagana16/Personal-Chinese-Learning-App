import { createRequire } from 'node:module';
import type manifest from './recordings/vocabulary.json';

export const lessonWords: typeof manifest = createRequire(import.meta.url)('./recordings/vocabulary.json');

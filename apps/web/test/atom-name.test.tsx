import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AtomName, atomName } from '../src/atom-name.js';
import { AtomDetailPage } from '../src/pages/atom-detail.js';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('returns the form once when the label equals the form', () => {
  expect(atomName({ form: '一', label: '一' })).toBe('一');
});

it('returns form and label when they differ', () => {
  expect(atomName({ form: '日', label: 'sun' })).toBe('日 sun');
});

it('renders a single lang=zh span when the label equals the form', () => {
  const { container } = render(<p><AtomName atom={{ form: '一', label: '一' }} /></p>);
  expect(container.textContent).toBe('一');
  expect(container.querySelector('span[lang="zh"]')?.textContent).toBe('一');
});

it('renders the label after the form when they differ', () => {
  const { container } = render(<p><AtomName atom={{ form: '日', label: 'sun' }} /></p>);
  expect(container.textContent).toBe('日 sun');
  expect(container.querySelector('span[lang="zh"]')?.textContent).toBe('日');
});

it('atom detail shows a corpus-style part once', async () => {
  const atom = { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: '明', meaning: 'bright', pinyin: 'míng', mnemonic: null, mnemonicReviewed: false };
  const part = { ...atom, id: 'character:yi', form: '一', label: '一', meaning: 'one' };
  const detail = { atom, unlocked: true, parts: [{ atom: part, slotIndex: 0, layout: 'left-right', requiredSkills: ['recognize'], mastered: false }], dependents: [], history: [] };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(detail), { status: 200 })));
  render(<MemoryRouter initialEntries={['/atom/character:ming']}><Routes><Route path="/atom/:id" element={<AtomDetailPage />} /></Routes></MemoryRouter>);
  const link = await screen.findByRole('link', { name: '一' });
  expect(link).toHaveAttribute('href', '/atom/character%3Ayi');
  expect(link.textContent).toBe('一');
});

import { afterEach, expect, it, vi } from 'vitest';
import { atomDetailSchema, repResultSchema, statsSchema } from '@app/contracts';
import type { AtomDetail, SubmitRep } from '@app/contracts';
import { apiGet, apiPost, ApiError } from '../src/api.js';

afterEach(() => vi.unstubAllGlobals());

it('rejects_invalid_response_and_preserves_api_error_code', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ repsToday: 'bad' }), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'rep_answered' }), { status: 409 }));
  vi.stubGlobal('fetch', fetchMock);
  const submission: SubmitRep = { answer: { kind: 'choice', choiceId: 'atom:a' } };

  await expect(apiGet('/stats', statsSchema)).rejects.toMatchObject({ status: 200, code: 'invalid_response' });
  await expect(apiPost('/sessions/s/reps/r', submission, repResultSchema)).rejects.toMatchObject({ status: 409, code: 'rep_answered' });
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/stats');
  expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(submission),
  });
});

it('preserves_defaulted_schema_output_type', async () => {
  const payload = {
    atom: { id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'horizontal' },
    unlocked: true,
    parts: [],
    dependents: [],
    history: [],
  };
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  // The shared detail schema has defaulted input nested inside its atom schema.
  const detail: AtomDetail = await apiGet('/atoms/a', atomDetailSchema);
  expect(detail.atom.mnemonicReviewed).toBe(false);
  expect(detail.atom.meaning).toBeNull();
});

it('reports_network_failures_and_keeps_read_cancellation_distinct', async () => {
  const controller = new AbortController();
  const fetchMock = vi.fn()
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockRejectedValueOnce(new DOMException('The operation was aborted', 'AbortError'));
  vi.stubGlobal('fetch', fetchMock);

  await expect(apiGet('/stats', statsSchema)).rejects.toMatchObject({ status: null, code: 'network_error' });
  await expect(apiGet('/stats', statsSchema, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ signal: controller.signal });
});

it('reports_unstructured_http_and_malformed_success_responses', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(new Response('server down', { status: 503 }))
    .mockResolvedValueOnce(new Response('not json', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);

  await expect(apiGet('/stats', statsSchema)).rejects.toMatchObject({ status: 503, code: 'http_error' });
  await expect(apiGet('/stats', statsSchema)).rejects.toMatchObject({ status: 200, code: 'invalid_response' });
  expect(ApiError).toBeDefined();
});

it('preserves_cancellation_during_response_read', async () => {
  const controller = new AbortController();
  const aborted = new DOMException('The operation was aborted', 'AbortError');
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => {
      controller.abort();
      throw aborted;
    },
  });
  vi.stubGlobal('fetch', fetchMock);

  await expect(apiGet('/stats', statsSchema, controller.signal)).rejects.toBe(aborted);
});

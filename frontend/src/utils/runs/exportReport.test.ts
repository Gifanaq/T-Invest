import { afterEach, describe, expect, it, vi } from 'vitest';

import { makeRunDetail } from '../../../tests/apiFixtures';
import { toResult } from '../mappers/toResult';
import { buildReportCsv, downloadReport } from './exportReport';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('buildReportCsv', () => {
  it('exports exact quantities separately and uses Russian decimal separators', () => {
    const result = toResult(makeRunDetail());
    expect(result).not.toBeNull();
    if (!result) throw new Error('Missing fixture');
    const csv = buildReportCsv(result);
    expect(csv.match(/^"Стратегия";/gm)).toHaveLength(1);
    expect(csv.match(/^"(Тикеры|Инструменты)";/gm)).toHaveLength(1);
    expect(csv).toContain('Запрошено');
    expect(csv).toContain('Исполнено');
    expect(csv).not.toContain('tradeNote');
    expect(csv).toContain('"1224";"1224";"272,2800";"333270,72";"166,64";"342,72"');
    expect(csv).toContain('"Покупка"');
  });
});

describe('downloadReport', () => {
  it('downloads the UTF-8 CSV bytes with BOM and revokes its object URL', async () => {
    const result = toResult(makeRunDetail());
    if (!result) throw new Error('Missing fixture');
    const created: Blob[] = [];
    const createUrl = vi.fn((blob: Blob) => {
      created.push(blob);
      return 'blob:report';
    });
    const revokeUrl = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL: createUrl, revokeObjectURL: revokeUrl });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const link = document.createElement('a');
    vi.spyOn(document, 'createElement').mockReturnValue(link);
    vi.useFakeTimers();

    downloadReport(result);

    expect(created).toHaveLength(1);
    const blob = created[0];
    if (!blob) throw new Error('Expected report Blob');
    const encoded = new Uint8Array(await blob.arrayBuffer());
    expect([...encoded.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const content = await blob.text();
    expect(content).toContain('"Время (МСК)"');
    expect(content).toContain('"Покупка"');
    expect(content).toContain('"272,2800"');
    expect(content).toContain('"333270,72"');
    expect(link.download).toBe(`${result.id}.csv`);

    vi.advanceTimersByTime(1000);
    expect(revokeUrl).toHaveBeenCalledWith('blob:report');
  });
});

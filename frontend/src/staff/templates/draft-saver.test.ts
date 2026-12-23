import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DraftSaver, type SaveDraft } from './draft-saver';

const content = { titleRu: '', titleKk: '', questions: [] };
const title = (saver: DraftSaver, titleRu: string) =>
  saver.change((current) => ({ ...current, titleRu }));

describe('DraftSaver', () => {
  const save = vi.fn<SaveDraft>();
  let saver: DraftSaver;

  beforeEach(() => {
    save.mockReset();
    saver = new DraftSaver(content, 'v1', save);
  });

  it('правку во время запроса отправляет следом с новой редакцией', async () => {
    save.mockImplementationOnce(() => {
      title(saver, 'второе');
      return Promise.resolve({ status: 200, updatedAt: 'v2' });
    });
    save.mockResolvedValueOnce({ status: 200, updatedAt: 'v3' });
    title(saver, 'первое');
    expect(await saver.flush()).toBe(true);
    expect(save.mock.calls.map(([sent, revision]) => [sent.titleRu, revision])).toEqual([
      ['первое', 'v1'],
      ['второе', 'v2'],
    ]);
    expect(saver.revision).toBe('v3');
    expect(saver.getState().sync).toBe('saved');
  });

  it('после обрыва хранит правку и сохраняет её повторно', async () => {
    save.mockResolvedValueOnce({ status: 0 });
    title(saver, 'текст');
    expect(await saver.flush()).toBe(false);
    expect(saver.getState()).toMatchObject({ sync: 'failed', content: { titleRu: 'текст' } });
    expect(saver.hasUnsaved).toBe(true);
    save.mockResolvedValueOnce({ status: 200, updatedAt: 'v2' });
    expect(await saver.flush()).toBe(true);
  });

  it('при чужой правке останавливается', async () => {
    save.mockResolvedValueOnce({ status: 409 });
    title(saver, 'текст');
    expect(await saver.flush()).toBe(false);
    title(saver, 'ещё');
    expect(await saver.flush()).toBe(false);
    expect(saver.getState().sync).toBe('conflict');
    expect(save).toHaveBeenCalledTimes(1);
  });
});

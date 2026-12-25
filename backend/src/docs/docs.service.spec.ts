import { beforeEach, describe, expect, it, vi } from 'vitest';

const files = vi.hoisted(() => ({ storedFile: vi.fn(), removeUploads: vi.fn(), presignPut: vi.fn(async () => 'https://put') }));
vi.mock('../uploads/uploads.js', async (original) => ({ ...(await original<object>()), ...files }));

import { DocsService } from './docs.service.js';

const user = { id: 'user-1' };
const file = { fileName: 'rules.pdf', mimeType: 'application/pdf', sizeBytes: 8_000_000 };

describe('direct document uploads', () => {
  const doc = { findFirst: vi.fn(), create: vi.fn(async (q: { data: object }) => q.data) };
  const buildings = { requireMember: vi.fn(async () => user), isManager: vi.fn(async () => false) };
  const service = new DocsService({ doc } as never, buildings as never);
  const start = () => service.startDirectUpload('sub', 'b1', file);

  beforeEach(() => {
    vi.clearAllMocks();
    doc.findFirst.mockResolvedValue(null);
    files.storedFile.mockResolvedValue({ sizeBytes: 8_000_000, mimeType: 'application/pdf' });
  });

  it('adds the document with the size and type that really arrived', async () => {
    const { key } = await start();
    expect(key).toMatch(/^buildings\/b1\/documents\/user-1\./);
    const row = await service.finishDirectUpload('sub', 'b1', { key, fileName: 'rules.pdf' });
    expect(row).toMatchObject({ src: key, title: 'rules', sizeBytes: 8_000_000, committeeOnly: false });
  });

  it('refuses a wrong type or a file over the limit before uploading', async () => {
    await expect(service.startDirectUpload('sub', 'b1', { ...file, mimeType: 'text/html' })).rejects.toMatchObject({ status: 400 });
    await expect(service.startDirectUpload('sub', 'b1', { ...file, sizeBytes: 11 * 1024 * 1024 })).rejects.toMatchObject({ status: 413 });
  });

  it("refuses another person's or another building's file, and never deletes it", async () => {
    for (const key of ['buildings/b1/documents/user-2.x-a.pdf', 'buildings/b2/documents/user-1.x-a.pdf']) {
      await expect(service.finishDirectUpload('sub', 'b1', { key, fileName: 'a.pdf' })).rejects.toMatchObject({ status: 403 });
    }
    expect(files.removeUploads).not.toHaveBeenCalled();
  });

  it('refuses the same file twice and keeps it', async () => {
    const { key } = await start();
    doc.findFirst.mockResolvedValue({ id: 'd1' });
    await expect(service.finishDirectUpload('sub', 'b1', { key, fileName: 'a.pdf' })).rejects.toMatchObject({ status: 400 });
    expect(files.removeUploads).not.toHaveBeenCalled();
  });

  it('says so when nothing arrived, and removes a file that turned out too big', async () => {
    const { key } = await start();
    files.storedFile.mockResolvedValueOnce(null);
    await expect(service.finishDirectUpload('sub', 'b1', { key, fileName: 'a.pdf' })).rejects.toThrow('did not arrive');
    files.storedFile.mockResolvedValueOnce({ sizeBytes: 50_000_000, mimeType: 'application/pdf' });
    await expect(service.finishDirectUpload('sub', 'b1', { key, fileName: 'a.pdf' })).rejects.toMatchObject({ status: 413 });
    expect(files.removeUploads).toHaveBeenCalledWith([key]);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { publishTicketReply } from './ticketReply';

describe('ticket reply and attachment boundary',()=>{
  it('posts a note without touching the public attachment service, even with a stale file',async()=>{
    const post=vi.fn().mockResolvedValue(undefined),upload=vi.fn().mockResolvedValue(undefined);
    await expect(publishTicketReply('note','internal','stale file',post,upload)).resolves.toBeNull();
    expect(post).toHaveBeenCalledExactlyOnceWith('note','internal');
    expect(upload).not.toHaveBeenCalled();
  });
  it('preserves the file for attachment-only recovery after the public message commits',async()=>{
    const post=vi.fn().mockResolvedValue(undefined);
    const upload=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    const failed=await publishTicketReply('message','public','file',post,upload);
    expect(failed).toBe('file');
    await upload(failed);
    expect(post).toHaveBeenCalledTimes(1);
    expect(upload.mock.calls).toEqual([['file'],['file']]);
  });
  it('does not upload anything if the reply itself fails',async()=>{
    const post=vi.fn().mockRejectedValue(new Error('denied')),upload=vi.fn();
    await expect(publishTicketReply('message','public','file',post,upload)).rejects.toThrow('denied');
    expect(upload).not.toHaveBeenCalled();
  });
});

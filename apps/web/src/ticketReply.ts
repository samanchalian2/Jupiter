export type ReplyChannel = 'message' | 'note';

export async function publishTicketReply<FileType>(
  channel: ReplyChannel,
  body: string,
  file: FileType | null,
  post: (channel: ReplyChannel, body: string) => Promise<unknown>,
  upload: (file: FileType) => Promise<void>,
): Promise<FileType | null> {
  await post(channel, body);
  if (channel !== 'message' || file === null) return null;
  try {
    await upload(file);
    return null;
  } catch {
    return file;
  }
}

export type RequestFailure = Error & { status?: number; retryAfter?: string | null };

export function retryAt(cause: RequestFailure, now = Date.now()) {
  const hint = cause.retryAfter?.trim();
  if (hint) {
    const until = /^\d+$/.test(hint) ? now + Number(hint) * 1000 : Date.parse(hint);
    if (Number.isFinite(until) && until > now) return until;
  }
  return cause.status === 429 ? now + 5000 : 0;
}

export function statusAllowed(from: string, to: string, owner: boolean, staff: boolean) {
  // Mirror the commands offered here against TicketService.changeStatus and assertTransition.
  if (to === 'OPEN') return (owner || staff) && ['RESOLVED', 'CLOSED'].includes(from);
  if (!staff || owner) return false;
  if (to === 'IN_PROGRESS') return from === 'OPEN' || from === 'WAITING_FOR_REQUESTER';
  return to === 'RESOLVED' && (from === 'OPEN' || from === 'IN_PROGRESS');
}

export function reviewState(status: string, fresh: boolean, previous: boolean) {
  if (status === 'completed' && !fresh) return previous ? 'stale' : 'insufficient';
  if (status === 'insufficient' && previous) return 'stale';
  return status;
}

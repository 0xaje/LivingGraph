'use client';
// Browser-side reads through the same-origin proxy. Every result carries the time it was read.
import {useQuery} from '@tanstack/react-query';
import type {ApiResult} from './types';

export async function readClient<T>(path: string, timeout = 12000): Promise<ApiResult<T>> {
  const readAt = Date.now();
  try {
    const response = await fetch(path, {cache: 'no-store', signal: AbortSignal.timeout(timeout)});
    const body = await response.json().catch(() => null);
    if (!response.ok) return {ok: false, status: response.status, error: body?.error ?? 'The read service returned an error.', readAt, detail: body};
    return {ok: true, status: response.status, data: body as T, readAt};
  } catch {
    return {ok: false, status: 0, error: 'The LivingGraph read service is unreachable.', readAt};
  }
}

export function useRead<T>(path: string | null, options: {refetchInterval?: number; enabled?: boolean} = {}) {
  return useQuery({
    queryKey: ['read', path],
    queryFn: () => readClient<T>(path!),
    enabled: Boolean(path) && options.enabled !== false,
    refetchInterval: options.refetchInterval,
  });
}

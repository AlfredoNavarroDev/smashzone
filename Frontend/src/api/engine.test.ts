import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tryFetchLive } from './engine'

function stubSlowFetch(resolveAfterMs: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, opts: RequestInit) => {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => resolve({ ok: true, status: 200, json: async () => ({ ok: true }) }),
          resolveAfterMs
        )
        opts.signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })
  )
}

describe('tryFetchLive', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('usa 900ms de timeout por defecto y cae al motor simulado si el backend tarda más', async () => {
    stubSlowFetch(2000)

    const promise = tryFetchLive('/salas', {})
    await vi.advanceTimersByTimeAsync(2000)
    const result = await promise

    expect(result).toEqual({ handled: false })
  })

  it('respeta un timeoutMs mayor para llamadas lentas, como /pagos que llama a la pasarela Culqi', async () => {
    stubSlowFetch(2000)

    const promise = tryFetchLive('/pagos', {}, null, 5000)
    await vi.advanceTimersByTimeAsync(2000)
    const result = await promise

    expect(result).toEqual({ handled: true, data: { ok: true } })
  })
})

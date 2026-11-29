import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiDomainError, tryFetchLive } from './engine'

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

  it('muestra error de conexión y no simula una operación tras un timeout', async () => {
    stubSlowFetch(20000)

    const promise = tryFetchLive('/reservas', { method: 'POST' })
    const assertion = expect(promise).rejects.toMatchObject({ status: 503 })
    await vi.advanceTimersByTimeAsync(10000)

    await assertion
  })

  it('respeta un timeoutMs mayor para llamadas lentas, como /pagos que llama a la pasarela Culqi', async () => {
    stubSlowFetch(2000)

    const promise = tryFetchLive('/pagos', {}, null, 20000)
    await vi.advanceTimersByTimeAsync(2000)
    const result = await promise

    expect(result).toEqual({ handled: true, data: { ok: true } })
  })

  it('propaga errores HTTP del backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 409, json: async () => ({ detail: 'Horario ocupado' }),
    }))
    await expect(tryFetchLive('/reservas')).rejects.toEqual(new ApiDomainError(409, 'Horario ocupado'))
  })
})

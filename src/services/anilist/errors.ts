export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class RateLimitedError extends Error {
  readonly retryAt: number
  constructor(retryAt: number) {
    super('Too many requests to the anime database')
    this.name = 'RateLimitedError'
    this.retryAt = retryAt
  }
}

export class OfflineError extends Error {
  constructor(message = 'You are offline and this content is not saved on this device') {
    super(message)
    this.name = 'OfflineError'
  }
}

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message = 'The anime database returned an error') {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

export function abortError(): Error {
  return new DOMException('The operation was aborted', 'AbortError')
}

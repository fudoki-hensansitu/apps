export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>
}
export interface Fetcher {
  fetch(request: Request): Promise<Response>
}

export interface Env {
  AI?: unknown
  FISCAL?: import('./fudoki-api').FiscalRpc
  SAMPLES?: Fetcher
  ASSETS?: Fetcher
  CHAT_RATE_LIMIT?: RateLimiter
  VIEW_RATE_LIMIT?: RateLimiter
  CHAT_MODEL?: string
  CHAT_REASONING_EFFORT?: string
  TURNSTILE_SITE_KEY?: string
  TURNSTILE_SECRET_KEY?: string
  API_RELAY?: string
}

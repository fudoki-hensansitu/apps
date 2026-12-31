import { defineHandler } from 'void'
import { sitemapProjectsResponse } from '../../../../server/jurisdiction-routes'
import type { Env } from '../../../../server/env'

export const GET = defineHandler((c) => {
  const code = c.req.param('code') ?? ''
  if (!/^\d{6}$/.test(code)) return c.notFound()
  return sitemapProjectsResponse(c.env as unknown as Env, code)
})

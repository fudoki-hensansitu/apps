import { defineHandler } from 'void'
import { coverageResponse } from '../../server/jurisdiction-routes'
import type { Env } from '../../server/env'

export const GET = defineHandler((c) => coverageResponse(c.env as unknown as Env))

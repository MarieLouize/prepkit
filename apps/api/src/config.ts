import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

let loaded = false

function loadFile(path: string): boolean {
  if (!existsSync(path)) return false
  const content = readFileSync(path, 'utf8')
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 0) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (key && process.env[key] === undefined) process.env[key] = value
  }
  return true
}

export function loadEnv(): void {
  if (loaded) return
  loaded = true
  const candidates = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), 'apps/api/.env'),
    resolve(process.cwd(), '../../.env'),
  ]
  for (const path of candidates) {
    if (loadFile(path)) break
  }
}

export interface AppConfig {
  supabaseUrl: string
  supabaseServiceRoleKey: string
  port: number
  corsOrigins: string[]
  nodeEnv: string
  docsEnabled: boolean
  paystackSecretKey: string | null
  paystackBaseUrl: string
  frontendUrl: string | null
}

export function getConfig(): AppConfig {
  loadEnv()
  const supabaseUrl = process.env.SUPABASE_URL?.trim()
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required')
  }
  const port = Number(process.env.PORT ?? 3000)
  const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development'
  const docsEnabled = process.env.ENABLE_DOCS === 'true' || nodeEnv !== 'production'
  return {
    supabaseUrl,
    supabaseServiceRoleKey,
    port: Number.isFinite(port) ? port : 3000,
    corsOrigins,
    nodeEnv,
    docsEnabled,
    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY?.trim() || null,
    paystackBaseUrl: (process.env.PAYSTACK_BASE_URL ?? 'https://api.paystack.co').replace(/\/$/, ''),
    frontendUrl: process.env.FRONTEND_URL?.trim() || null,
  }
}

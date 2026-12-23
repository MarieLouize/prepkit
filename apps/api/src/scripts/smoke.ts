interface CheckResult {
  name: string
  ok: boolean
  status?: number
  detail?: string
}

async function check(name: string, url: string, expectedStatus: number, token?: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = {}
    if (token) headers.Authorization = `Bearer ${token}`
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) })
    let detail: string | undefined
    try {
      const body = (await response.json()) as Record<string, unknown>
      detail = JSON.stringify(body).slice(0, 300)
    } catch {
      detail = undefined
    }
    return { name, ok: response.status === expectedStatus, status: response.status, detail }
  } catch (error) {
    return { name, ok: false, detail: error instanceof Error ? error.message : String(error) }
  }
}

async function main() {
  const base = (process.env.API_BASE_URL ?? 'http://localhost:4000').replace(/\/$/, '')
  const token = process.env.SMOKE_ACCESS_TOKEN
  const checks: CheckResult[] = []
  checks.push(await check('health', `${base}/v1/health`, 200))
  checks.push(await check('me-unauthorized', `${base}/v1/me`, 401))
  if (token) checks.push(await check('me-authorized', `${base}/v1/me`, 200, token))
  const readiness = await check('ready', `${base}/v1/health/ready`, 200)
  checks.push(readiness)
  const ok = checks.every((result) => result.ok)
  console.log(JSON.stringify({ ok, baseUrl: base, checks }, null, 2))
  if (!ok) process.exit(1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

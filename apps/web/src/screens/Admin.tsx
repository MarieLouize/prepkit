import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, StatTile } from '../components/ui'
import { ErrorState, PageHeader, toast } from '../components/primitives'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

function text(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined) return fallback
  return String(value)
}

export default function Admin() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [busyId, setBusyId] = useState('')

  const meQuery = useQuery({ queryKey: ['me'], queryFn: api.me.get, enabled: realUser })
  const isAdmin = Boolean(meQuery.data?.isAdmin || meQuery.data?.role === 'admin')

  const metricsQuery = useQuery({ queryKey: ['admin', 'metrics'], queryFn: api.admin.metrics, enabled: isAdmin })
  const reportsQuery = useQuery({ queryKey: ['admin', 'reports'], queryFn: () => api.admin.reports(), enabled: isAdmin })
  const flagsQuery = useQuery({ queryKey: ['admin', 'flags'], queryFn: api.admin.fraudFlags, enabled: isAdmin })
  const auditQuery = useQuery({ queryKey: ['admin', 'audit'], queryFn: () => api.admin.auditLogs(50), enabled: isAdmin })

  async function resolveReport(id: string) {
    if (busyId) return
    setBusyId(`report-${id}`)
    try {
      await api.admin.updateReport(id, { status: 'resolved' })
      toast.success('Report resolved')
      void queryClient.invalidateQueries({ queryKey: ['admin'] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update report')
    } finally {
      setBusyId('')
    }
  }

  async function resolveFlag(id: number) {
    if (busyId) return
    setBusyId(`flag-${id}`)
    try {
      await api.admin.resolveFlag(id)
      toast.success('Flag resolved')
      void queryClient.invalidateQueries({ queryKey: ['admin'] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not resolve flag')
    } finally {
      setBusyId('')
    }
  }

  if (realUser && meQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Admin" subtitle="Operations dashboard" backLabel="Settings" onBack={() => navigate('/settings')} />
        <Card><p className="text-sm font-bold text-ink-600">Checking access…</p></Card>
      </main>
    )
  }

  if (!realUser || !isAdmin) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Admin" subtitle="Operations dashboard" backLabel="Settings" onBack={() => navigate('/settings')} />
        <Card className="text-center">
          <p className="text-[26px]" aria-hidden="true">🔒</p>
          <h1 className="mt-1 text-[22px]">Admin access required</h1>
          <p className="mt-1 text-sm font-bold text-ink-600">
            This area is limited to PrepKit administrators.
          </p>
          <div className="mt-3">
            <Button block onClick={() => navigate('/settings')}>Back to settings</Button>
          </div>
        </Card>
      </main>
    )
  }

  const metrics = metricsQuery.data
  const reports = reportsQuery.data ?? []
  const flags = flagsQuery.data ?? []
  const audit = auditQuery.data ?? []

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader title="Admin" subtitle="Operations dashboard" backLabel="Settings" onBack={() => navigate('/settings')} />

      {metricsQuery.isError && (
        <Card>
          <ErrorState
            title="Could not load admin metrics"
            description="Check your connection and try again."
            onRetry={() => void metricsQuery.refetch()}
          />
        </Card>
      )}

      {metrics && (
        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <StatTile label="Users" value={metrics.users ?? 0} hint="total" tone="mint" />
          <StatTile label="Premium" value={metrics.premiumUsers ?? 0} hint="active" tone="lilac" />
          <StatTile label="Attempts" value={(metrics.attempts ?? 0).toLocaleString()} hint="all time" tone="sky" />
          <StatTile label="Open reports" value={metrics.openReports ?? 0} hint="queue" tone="butter" />
          <StatTile label="Mocks" value={(metrics.submittedMocks ?? 0).toLocaleString()} hint="submitted" tone="peach" />
          <StatTile label="Subscriptions" value={metrics.activeSubscriptions ?? 0} hint="active" tone="lime" />
          <StatTile label="Revenue" value={`₦${(metrics.revenueNgn ?? 0).toLocaleString()}`} hint="total" tone="mint" />
          <StatTile label="Fraud flags" value={metrics.openFraudFlags ?? 0} hint="open" tone="coral" />
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Card>
        <div className="flex items-center justify-between">
          <p className="lab">Question reports</p>
          <span className="text-[12px] font-bold text-ink-600">{reports.length} recent</span>
        </div>
        {reportsQuery.isError && (
          <p className="mt-2 text-sm font-bold text-coral-700">Could not load reports.</p>
        )}
        {reports.length === 0 ? (
          <p className="mt-2 text-sm font-bold text-ink-600">No question reports yet.</p>
        ) : (
          <div className="mt-2 grid gap-2">
            {reports.map((report) => (
              <div key={text(report.id)} className="rounded-jf-md border-2 border-cream-300 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge">{text(report.status)}</span>
                  <span className="text-[11px] font-bold text-ink-600">
                    {report.created_at ? new Date(String(report.created_at)).toLocaleDateString() : ''}
                  </span>
                </div>
                <p className="mt-1 text-sm font-extrabold">{text(report.question_id)}</p>
                <p className="text-[13px] font-bold text-ink-600">{text(report.reason)}</p>
                {report.message ? (
                  <p className="mt-1 text-sm">{text(report.message)}</p>
                ) : null}
                {report.status !== 'resolved' && report.status !== 'dismissed' && (
                  <div className="mt-2">
                    <Button
                      block
                      variant="neutral"
                      className="h-9 min-w-0 text-[13px]"
                      loading={busyId === `report-${String(report.id)}`}
                      disabled={Boolean(busyId)}
                      onClick={() => void resolveReport(String(report.id))}
                    >
                      {busyId === `report-${String(report.id)}` ? 'Resolving…' : 'Mark resolved'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <p className="lab">Fraud flags</p>
          <span className="text-[12px] font-bold text-ink-600">{flags.length} open</span>
        </div>
        {flags.length === 0 ? (
          <p className="mt-2 text-sm font-bold text-ink-600">No open fraud flags.</p>
        ) : (
          <div className="mt-2 grid gap-2">
            {flags.map((flag) => (
              <div key={text(flag.id)} className="flex items-center justify-between gap-3 rounded-jf-md border-2 border-cream-300 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">Flag #{text(flag.id)}</p>
                  <p className="text-[12px] font-bold text-ink-600">
                    {text(flag.reason)} · {text(flag.user_id)}
                  </p>
                </div>
                <Button
                  className="h-9 min-w-0 px-3 text-[12px]"
                  loading={busyId === `flag-${String(flag.id)}`}
                  disabled={Boolean(busyId)}
                  onClick={() => void resolveFlag(Number(flag.id))}
                >
                  {busyId === `flag-${String(flag.id)}` ? 'Resolving…' : 'Resolve'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
      </div>

      <Card>
        <p className="lab">Recent audit logs</p>
        {audit.length === 0 ? (
          <p className="mt-2 text-sm font-bold text-ink-600">No audit activity yet.</p>
        ) : (
          <div className="mt-2 grid gap-2 lg:grid-cols-2 lg:items-start">
            {audit.slice(0, 15).map((row) => (
              <div key={text(row.id)} className="border-b border-cream-200 pb-2 last:border-0 last:pb-0">
                <p className="text-[13px] font-extrabold">{text(row.action)}</p>
                <p className="text-[11px] font-bold text-ink-600">
                  {text(row.entity_type)} · {text(row.entity_id)} ·{' '}
                  {row.created_at ? new Date(String(row.created_at)).toLocaleString() : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  )
}

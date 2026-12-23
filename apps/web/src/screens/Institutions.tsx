import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, StatTile } from '../components/ui'
import { Badge, ErrorState, Input, PageHeader, toast } from '../components/primitives'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

function text(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined) return fallback
  return String(value)
}

export default function Institutions() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [selectedId, setSelectedId] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const listQuery = useQuery({
    queryKey: ['institutions'],
    queryFn: api.institutions.list,
    enabled: realUser,
  })
  const institutions = listQuery.data ?? []
  const activeId = selectedId || text(institutions[0]?.id, '')
  const membersQuery = useQuery({
    queryKey: ['institutions', activeId, 'members'],
    queryFn: () => api.institutions.members(activeId),
    enabled: realUser && Boolean(activeId),
  })
  const overviewQuery = useQuery({
    queryKey: ['institutions', activeId, 'overview'],
    queryFn: () => api.institutions.overview(activeId),
    enabled: realUser && Boolean(activeId),
  })
  const active = institutions.find((item) => text(item.id) === activeId)
  const overlapped = (overviewQuery.data ?? {}) as Record<string, unknown>

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['institutions'] })
  }

  async function create() {
    if (!name.trim() || busy) return
    setBusy(true)
    try {
      await api.institutions.create(name.trim())
      setName('')
      invalidate()
      toast.success('Institution created')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create institution')
    } finally {
      setBusy(false)
    }
  }

  async function join() {
    if (!code.trim() || busy) return
    setBusy(true)
    try {
      await api.institutions.join(code.trim().toUpperCase())
      setCode('')
      invalidate()
      toast.success('Joined institution')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not join institution')
    } finally {
      setBusy(false)
    }
  }

  async function invite(role: 'student' | 'teacher') {
    if (!activeId || busy) return
    setBusy(true)
    try {
      const invite = await api.institutions.createInvite(activeId, role)
      toast.success(`${role} code: ${text(invite.code)}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create invite')
    } finally {
      setBusy(false)
    }
  }

  async function leave() {
    if (!activeId || busy) return
    setBusy(true)
    try {
      await api.institutions.leave(activeId)
      setSelectedId('')
      invalidate()
      toast.success('Left institution')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not leave institution')
    } finally {
      setBusy(false)
    }
  }

  if (!realUser) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Institutions" subtitle="Schools and learning centres" backLabel="Settings" onBack={() => navigate('/settings')} />
        <Card className="text-center">
          <p className="text-sm font-bold text-ink-600">Sign in to manage institutions.</p>
          <div className="mt-3">
            <Button block onClick={() => navigate('/login')}>Log in</Button>
          </div>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader title="Institutions" subtitle="Schools and learning centres" backLabel="Settings" onBack={() => navigate('/settings')} />

      {listQuery.isLoading && (
        <Card><p className="text-sm font-bold text-ink-600">Loading institutions…</p></Card>
      )}
      {listQuery.isError && (
        <Card>
          <ErrorState
            title="Could not load institutions"
            description="Check your connection and try again."
            onRetry={() => void listQuery.refetch()}
          />
        </Card>
      )}

      <Card className="grid gap-3">
        <p className="lab">Your institutions</p>
        {institutions.length === 0 ? (
          <p className="text-sm font-bold text-ink-600">
            You are not part of an institution yet. Create one or join with a code.
          </p>
        ) : (
          <div className="grid gap-2">
            {institutions.map((item) => (
              <button
                key={text(item.id)}
                type="button"
                className="sc"
                onClick={() => setSelectedId(text(item.id))}
                aria-pressed={text(item.id) === activeId}
              >
                <span className="t">
                  <b>{text(item.name)}</b>
                  <span>
                    {text(item.myRole)} · {text(item.memberCount, '0')} members
                  </span>
                </span>
                {text(item.id) === activeId && <span className="pk-badge">Selected</span>}
              </button>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="grid gap-3">
          <p className="lab">Create institution</p>
          <Input
            label="Institution name"
            placeholder="e.g. Bright Future Academy"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button block disabled={!name.trim()} loading={busy} onClick={() => void create()}>
            {busy ? 'Working…' : 'Create'}
          </Button>
        </Card>
        <Card className="grid gap-3">
          <p className="lab">Join with code</p>
          <Input
            label="Invite code"
            placeholder="e.g. AB12CD34"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
          />
          <Button block disabled={!code.trim()} loading={busy} onClick={() => void join()}>
            {busy ? 'Working…' : 'Join institution'}
          </Button>
        </Card>
      </div>

      {active && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <StatTile label="Members" value={Number(overlapped.memberCount ?? membersQuery.data?.length ?? 0)} hint="total" tone="sky" />
            <StatTile label="Active" value={Number(overlapped.activeThisWeek ?? 0)} hint="this week" tone="mint" />
            <StatTile label="Readiness" value={`${Math.round(Number(overlapped.avgReadiness ?? 0))}%`} hint="average" tone="butter" />
          </div>

          <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="lab">Selected institution</p>
                <h2 className="mt-1 text-[20px]">{text(active.name)}</h2>
              </div>
              <Badge tone="leaf">{text(active.myRole)}</Badge>
            </div>
            {(text(active.myRole) === 'owner' || text(active.myRole) === 'teacher') && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="neutral" loading={busy} onClick={() => void invite('student')}>
                  Invite student
                </Button>
                <Button variant="neutral" loading={busy} onClick={() => void invite('teacher')}>
                  Invite teacher
                </Button>
              </div>
            )}
            {text(active.myRole) !== 'owner' && (
              <div className="mt-3">
                <Button block variant="secondary" loading={busy} onClick={() => void leave()}>
                  Leave institution
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <p className="lab">Members</p>
            {membersQuery.isLoading ? (
              <p className="mt-2 text-sm font-bold text-ink-600">Loading members…</p>
            ) : (membersQuery.data ?? []).length === 0 ? (
              <p className="mt-2 text-sm font-bold text-ink-600">No members yet.</p>
            ) : (
              <div className="mt-2 grid gap-2">
                {(membersQuery.data ?? []).map((member) => (
                  <div key={text(member.userId)} className="flex items-center justify-between border-b border-cream-200 pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-extrabold">{text(member.name)}</p>
                      <p className="text-[11px] font-bold text-ink-600">
                        {text(member.role)} · {text(member.state, 'Nigeria')}
                      </p>
                    </div>
                    <span className="text-[12px] font-extrabold tabular-nums">
                      {text(member.weeklyXp, '0')} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
          </div>
        </>
      )}
    </main>
  )
}

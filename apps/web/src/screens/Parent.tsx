import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, ProgressBar } from '../components/ui'
import { Avatar, Badge, ConfirmDialog, ErrorState, Input, PageHeader, StatCard, toast } from '../components/primitives'
import { parentStudent } from '../data/account'
import { api } from '../lib/api'
import { relativeTime } from '../lib/time'
import { useAuthStore } from '../state/authStore'

export default function Parent() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [selectedId, setSelectedId] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [unlinkId, setUnlinkId] = useState<string | null>(null)

  const childrenQuery = useQuery({
    queryKey: ['parent', 'children'],
    queryFn: api.parent.children,
    enabled: realUser,
  })
  const statusQuery = useQuery({
    queryKey: ['parent', 'status'],
    queryFn: api.parent.status,
    enabled: realUser,
  })
  const children = childrenQuery.data ?? []
  const activeChildId = selectedId || children[0]?.studentId || ''
  const detailQuery = useQuery({
    queryKey: ['parent', 'child', activeChildId],
    queryFn: () => api.parent.childDetail(activeChildId),
    enabled: realUser && Boolean(activeChildId),
  })

  useEffect(() => {
    if (!selectedId && children[0]) setSelectedId(children[0].studentId)
  }, [children, selectedId])

  const detail = detailQuery.data
  const progress = detail?.progress
  const student = detail?.student
  const weakTopics = useMemo(
    () => (progress?.weakTopics ?? []).slice(0, 4),
    [progress?.weakTopics],
  )
  const recentMocks = useMemo(
    () => (progress?.scoreTrend ?? []).slice(-5).reverse(),
    [progress?.scoreTrend],
  )
  const predicted = recentMocks.find((item) => item.kind === 'mock')?.predicted ?? null

  function invalidateParent() {
    void queryClient.invalidateQueries({ queryKey: ['parent'] })
  }

  async function createInvite() {
    if (busy) return
    setBusy(true)
    try {
      const invite = await api.parent.createInvite(30)
      toast.success(`Parent code created: ${invite.code}`)
      invalidateParent()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create parent code')
    } finally {
      setBusy(false)
    }
  }

  async function revokeInvite(id: string) {
    try {
      await api.parent.revokeInvite(id)
      toast.success('Invite revoked')
      invalidateParent()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not revoke invite')
    }
  }

  async function redeem() {
    if (!code.trim() || busy) return
    setBusy(true)
    try {
      await api.parent.redeem(code.trim().toUpperCase())
      setCode('')
      toast.success('Candidate linked')
      invalidateParent()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not redeem code')
    } finally {
      setBusy(false)
    }
  }

  async function revokeLink(linkId: string) {
    if (busy) return
    setBusy(true)
    try {
      await api.parent.revokeLink(linkId)
      setUnlinkId(null)
      toast.success('Link removed')
      invalidateParent()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove link')
    } finally {
      setBusy(false)
    }
  }

  async function share() {
    if (!realUser) {
      const text = `${parentStudent.name} is ${parentStudent.mastery}% mastered in Biology on PrepKit. Latest mock: ${parentStudent.recentMocks[0]?.predicted ?? 0}/100.`
      const nav = navigator as unknown as { share?: (data: { title?: string; text?: string; url?: string }) => Promise<void> }
      try {
        if (nav.share) await nav.share({ title: 'PrepKit parent report', text, url: window.location.href })
        else {
          await navigator.clipboard.writeText(`${text} ${window.location.href}`)
          toast.success('Report copied')
        }
      } catch {}
      return
    }
    if (!student) return
    const text = `${student.name} has ${Math.round(progress?.readiness.score ?? 0)}% readiness on PrepKit. Latest mock: ${predicted === null ? '—' : Math.round(predicted)}/400.`
    const nav = navigator as unknown as { share?: (data: { title?: string; text?: string; url?: string }) => Promise<void> }
    try {
      if (nav.share) {
        await nav.share({ title: 'PrepKit parent report', text, url: window.location.href })
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`)
        toast.success('Report copied')
      }
      void api.share.record({ artifactType: 'parent_report', channel: nav.share ? 'native' : 'clipboard' }).catch(() => undefined)
    } catch {}
  }

  if (!realUser) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Parent view" subtitle="A clear read on your child’s progress." backLabel="Home" onBack={() => navigate('/home')} />
        <Card>
          <div className="flex items-center gap-3">
            <Avatar name={parentStudent.name} size={56} />
            <div className="min-w-0 flex-1">
              <p className="font-sans text-[18px] text-ink-900">{parentStudent.name}</p>
              <p className="text-sm text-ink-600">{parentStudent.state} · JAMB {parentStudent.examYear}</p>
            </div>
            <button type="button" className="lnk" onClick={() => void share()}>Share</button>
          </div>
          <p className="mt-3 text-[12px] font-bold text-ink-600">
            Demo preview — sign in to create a real parent/child link.
          </p>
        </Card>
        <div className="grid grid-cols-3 gap-2">
          <StatCard label="Streak" value={parentStudent.streak} hint="days" />
          <StatCard label="Study time" value={`${parentStudent.studyMinutes}m`} hint="this week" />
          <StatCard label="Mastery" value={`${parentStudent.mastery}%`} hint="Biology" />
        </div>
        <Card>
          <p className="lab">Weak topics to watch</p>
          <div className="mt-2 grid gap-3">
            {parentStudent.weakTopics.map((topic) => (
              <div key={topic.topic} className="grid gap-1">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>{topic.topic}</span>
                  <span>{topic.mastery}%</span>
                </div>
                <ProgressBar value={topic.mastery} label={`${topic.topic} mastery`} />
              </div>
            ))}
          </div>
        </Card>
      </main>
    )
  }

  const loading =
    childrenQuery.isLoading || statusQuery.isLoading || (Boolean(activeChildId) && detailQuery.isLoading)
  const error = childrenQuery.isError || statusQuery.isError || detailQuery.isError

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Parent view"
        subtitle="A clear read on your child’s progress."
        backLabel="Home"
        onBack={() => navigate('/home')}
      />

      {loading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading parent access…</p>
        </Card>
      )}

      {error && (
        <Card>
          <ErrorState
            title="Could not load parent access"
            description="Check your connection and try again."
            onRetry={() => {
              void childrenQuery.refetch()
              void statusQuery.refetch()
              if (activeChildId) void detailQuery.refetch()
            }}
          />
        </Card>
      )}

      {!loading && !error && children.length > 0 && (
        <>
          {children.length > 1 && (
            <Card>
              <p className="lab">Linked candidates</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {children.map((child) => (
                  <button
                    key={child.studentId}
                    type="button"
                    className="chip"
                    aria-pressed={child.studentId === activeChildId}
                    onClick={() => setSelectedId(child.studentId)}
                  >
                    {child.name}
                  </button>
                ))}
              </div>
            </Card>
          )}

          {student && (
            <>
              <Card>
                <div className="flex items-center gap-3">
                  <Avatar name={student.name} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-[18px] text-ink-900">{student.name}</p>
                    <p className="text-sm text-ink-600">
                      {student.state || 'Nigeria'} · JAMB {student.examYear}
                    </p>
                  </div>
                  <button type="button" className="lnk" onClick={() => void share}>
                    Share
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="leaf">Linked</Badge>
                  {student.targetCourse && <Badge tone="sky">{student.targetCourse}</Badge>}
                </div>
              </Card>

              <div className="grid grid-cols-3 gap-2">
                <StatCard label="Streak" value={student.streak} hint="days" />
                <StatCard
                  label="Readiness"
                  value={`${Math.round(progress?.readiness.score ?? 0)}%`}
                  hint="overall"
                />
                <StatCard label="Attempts" value={progress?.attemptsCount ?? 0} hint="questions" />
              </div>

              <Card>
                <p className="lab">Recent mocks</p>
                {recentMocks.length === 0 ? (
                  <p className="mt-2 text-sm font-bold text-ink-600">
                    No submitted mocks yet.
                  </p>
                ) : (
                  <div className="mt-2 grid gap-2">
                    {recentMocks.map((mock) => (
                      <div
                        key={mock.id}
                        className="flex items-center justify-between border-b-2 border-cream-200 pb-2 last:border-0 last:pb-0"
                      >
                        <div>
                          <span className="block text-sm font-bold text-ink-600">
                            {mock.submittedAt ? relativeTime(Date.parse(mock.submittedAt)) : 'Submitted'}
                          </span>
                          <span className="text-[11px] font-bold text-ink-600 capitalize">{mock.kind}</span>
                        </div>
                        <span className="font-sans text-[18px] text-ink-900">
                          {mock.predicted === null ? '—' : Math.round(mock.predicted)}
                          <span className="text-[11px] font-bold text-ink-600">
                            {mock.kind === 'mock' ? '/400' : '/100'}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <p className="lab">Weak topics to watch</p>
                {weakTopics.length === 0 ? (
                  <p className="mt-2 text-sm font-bold text-ink-600">
                    No weak topics yet. {student.name.split(' ')[0]} needs a little more practice data.
                  </p>
                ) : (
                  <div className="mt-2 grid gap-3">
                    {weakTopics.map((topic) => (
                      <div key={topic.topicId} className="grid gap-1">
                        <div className="flex items-center justify-between text-sm font-bold">
                          <span>{topic.title}</span>
                          <span>{Math.round(topic.accuracy)}%</span>
                        </div>
                        <ProgressBar
                          value={Math.round(topic.accuracy)}
                          label={`${topic.title} mastery`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Button block variant="neutral" onClick={() => void share()}>
                Share progress report
              </Button>
            </>
          )}
        </>
      )}

      {!loading && !error && (
        <Card>
          <p className="lab">Parent links</p>
          {children.length > 0 ? (
            <div className="mt-2 grid gap-2">
              {children.map((child) => (
                <div key={child.linkId} className="flex items-center justify-between">
                  <span className="text-sm font-bold">{child.name}</span>
                  <button
                    type="button"
                    className="lnk"
                    onClick={() => setUnlinkId(child.linkId)}
                  >
                    Unlink
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-ink-600">
              Link to a candidate with their parent code, or create a code so your parent can follow
              you.
            </p>
          )}

          <div className="mt-4 grid gap-2">
            <p className="text-[13px] font-extrabold">I am a parent</p>
            <div className="flex gap-2">
              <Input
                label="Candidate's code"
                placeholder="e.g. AB12CD34"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
              />
              <Button
                className="mt-5 h-11 min-w-0 px-4 text-[13px]"
                disabled={!code.trim()}
                loading={busy}
                onClick={() => void redeem()}
              >
                Link
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            <p className="text-[13px] font-extrabold">I am a student</p>
            {(statusQuery.data?.invites.length ?? 0) > 0 && (
              <div className="grid gap-2">
                {statusQuery.data?.invites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between rounded-jf-md border-2 border-line bg-paper-50 p-3"
                  >
                    <div>
                      <p className="text-[16px] font-extrabold tracking-wide">{invite.code}</p>
                      <p className="text-[11px] font-bold text-ink-600">
                        Expires {new Date(invite.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="lnk"
                      onClick={() => void revokeInvite(invite.id)}
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
            {(statusQuery.data?.linkedParents.length ?? 0) > 0 && (
              <div className="grid gap-2">
                {statusQuery.data?.linkedParents.map((link) => (
                  <div key={link.linkId} className="flex items-center justify-between text-sm">
                    <span className="font-bold">{link.name}</span>
                    <button type="button" className="lnk" onClick={() => setUnlinkId(link.linkId)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Button block variant="neutral" loading={busy} onClick={() => void createInvite()}>
              {busy ? 'Working…' : 'Create parent code'}
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={unlinkId !== null}
        onOpenChange={(open) => !open && setUnlinkId(null)}
        title="Remove this link?"
        description="The parent or candidate will no longer be linked and will lose access to progress."
        confirmLabel={busy ? 'Removing…' : 'Remove link'}
        confirmLoading={busy}
        destructive
        onConfirm={() => {
          if (unlinkId) void revokeLink(unlinkId)
        }}
      />
    </main>
  )
}

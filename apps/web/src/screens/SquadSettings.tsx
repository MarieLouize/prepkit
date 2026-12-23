import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card } from '../components/ui'
import { ConfirmDialog, ErrorState, Input, PageHeader, SelectMenu, Switch, toast } from '../components/primitives'
import { LogOut, RefreshCw, Trash2, UserCog } from '../components/icons'
import { squads } from '../data/mock'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'
import { useSquadStore } from '../state/squadStore'

type ConfirmKind = 'leave' | 'delete' | 'transfer' | null

export default function SquadSettings() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { squadId = 'ui-science' } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo

  const created = useSquadStore((state) => state.created)
  const hostOf = useSquadStore((state) => state.hostOf)
  const demoLeave = useSquadStore((state) => state.leave)
  const demoRemove = useSquadStore((state) => state.removeSquad)
  const demoRelinquish = useSquadStore((state) => state.relinquishHost)

  const detailQuery = useQuery({
    queryKey: ['squad', squadId],
    queryFn: () => api.squads.detail(squadId),
    enabled: realUser && Boolean(squadId),
  })
  const detail = detailQuery.data

  const allDemo = [...created, ...squads]
  const demoSquad = allDemo.find((item) => item.id === squadId) ?? squads[0]!
  const fallback = demoSquad

  const squadName = realUser ? (detail?.name ?? '') : demoSquad.name
  const inviteCode = realUser ? detail?.inviteCode : undefined
  const isHost = realUser ? Boolean(detail?.isHost) : hostOf.includes(squadId)

  const [name, setName] = useState(squadName)
  const [inviteOnly, setInviteOnly] = useState(
    realUser ? detail?.privacy !== 'open' : demoSquad.privacy === 'Invite',
  )
  const [transferId, setTransferId] = useState('')
  const [confirm, setConfirm] = useState<ConfirmKind>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!realUser || !detail) return
    setName(detail.name)
    setInviteOnly(detail.privacy !== 'open')
  }, [realUser, detail])

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['squad', squadId] })
    void queryClient.invalidateQueries({ queryKey: ['squads'] })
  }

  async function save() {
    if (!name.trim()) {
      toast.error('Squad name cannot be empty')
      return
    }
    if (!realUser) {
      toast.success('Squad settings saved')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      await api.squads.update(squadId, {
        name: name.trim(),
        privacy: inviteOnly ? 'invite' : 'open',
      })
      invalidate()
      toast.success('Squad settings saved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save squad settings')
    } finally {
      setBusy(false)
    }
  }

  async function regenerate() {
    if (!realUser || busy) return
    setBusy(true)
    try {
      const result = await api.squads.regenerateInvite(squadId)
      invalidate()
      toast.success(`New invite code: ${result.inviteCode}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not regenerate invite code')
    } finally {
      setBusy(false)
    }
  }

  async function finish(kind: Exclude<ConfirmKind, null>) {
    if (!realUser) {
      if (kind === 'leave') {
        demoLeave(squadId)
        toast.success(`You left ${fallback.name}`)
        navigate('/squads')
        return
      }
      if (kind === 'delete') {
        demoRemove(squadId)
        toast.success('Squad deleted')
        navigate('/squads')
        return
      }
      demoRelinquish(squadId)
      toast.success('Host transferred (demo)')
      navigate(`/squad/${squadId}`)
      return
    }
    if (busy) return
    if (kind === 'transfer' && !transferId) {
      toast.error('Choose a member to become host')
      return
    }
    setBusy(true)
    try {
      if (kind === 'leave') {
        await api.squads.leave(squadId)
        toast.success('You left the squad')
        invalidate()
        navigate('/squads')
      } else if (kind === 'delete') {
        await api.squads.remove(squadId)
        toast.success('Squad deleted')
        invalidate()
        navigate('/squads')
      } else {
        await api.squads.transferHost(squadId, transferId)
        toast.success('Host transferred')
        invalidate()
        navigate(`/squad/${squadId}`)
      }
      setConfirm(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not complete action')
    } finally {
      setBusy(false)
    }
  }

  if (realUser && detailQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
        <PageHeader title="Squad settings" subtitle="Loading…" backLabel="Squad" onBack={() => navigate(`/squad/${squadId}`)} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading squad settings…</p>
        </Card>
      </main>
    )
  }

  if (realUser && detailQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
        <PageHeader title="Squad settings" subtitle="Squad settings" backLabel="Squad" onBack={() => navigate(`/squad/${squadId}`)} />
        <Card>
          <ErrorState
            title="Could not load squad settings"
            description="Check your connection and try again."
            onRetry={() => void detailQuery.refetch()}
          />
        </Card>
      </main>
    )
  }

  if (!isHost) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
        <PageHeader
          title="Squad settings"
          subtitle={squadName}
          backLabel="Squad"
          onBack={() => navigate(`/squad/${squadId}`)}
        />
        <Card className="text-center">
          <p className="text-[26px]" aria-hidden="true">
            🔒
          </p>
          <h2 className="mt-1 text-[20px]">Host only</h2>
          <p className="mt-1 text-sm font-bold text-ink-600">
            Only the squad host can change settings or manage members.
          </p>
          <div className="mt-3">
            <Button block onClick={() => navigate(`/squad/${squadId}`)}>
              Back to squad
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  const otherMembers = realUser
    ? (detail?.members ?? []).filter((member) => !member.isMe)
    : []

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
      <PageHeader
        title="Squad settings"
        subtitle={squadName}
        backLabel="Squad"
        onBack={() => navigate(`/squad/${squadId}`)}
      />

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Card className="grid gap-3">
        <Input
          label="Squad name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Switch
          checked={inviteOnly}
          onCheckedChange={setInviteOnly}
          label="Invite only"
          description="When on, only invited scholars can join."
        />
        {realUser && inviteCode && (
          <div>
            <p className="lab">Invite code</p>
            <p className="mt-1 rounded-jf-sm border-2 border-line bg-paper-50 p-3 text-[16px] font-extrabold tracking-wide">
              {inviteCode}
            </p>
          </div>
        )}
        <Button block loading={busy} onClick={() => void save()}>
          {busy ? 'Saving…' : 'Save changes'}
        </Button>
        {realUser && (
          <Button block variant="neutral" loading={busy} onClick={() => void regenerate()}>
            <RefreshCw size={16} aria-hidden="true" />
            Regenerate invite code
          </Button>
        )}
      </Card>

      <div className="grid gap-4">
      {realUser && otherMembers.length > 0 && (
        <Card>
          <p className="lab">Transfer host</p>
          <div className="mt-2">
            <SelectMenu
              label="Choose a new host"
              value={transferId}
              onChange={setTransferId}
              placeholder="Select member"
              options={otherMembers.map((member) => ({
                value: member.userId,
                label: member.name,
              }))}
            />
          </div>
        </Card>
      )}

      <Card>
        <p className="lab">Host actions</p>
        <div className="mt-2 grid gap-2">
          <Button
            block
            variant="neutral"
            disabled={realUser && otherMembers.length === 0}
            onClick={() => setConfirm('transfer')}
          >
            <UserCog size={18} aria-hidden="true" />
            Transfer host
          </Button>
          {(!realUser || otherMembers.length === 0) && (
            <Button block variant="neutral" onClick={() => setConfirm('leave')}>
              <LogOut size={18} aria-hidden="true" />
              Leave squad
            </Button>
          )}
          <Button block variant="secondary" onClick={() => setConfirm('delete')}>
            <Trash2 size={18} aria-hidden="true" />
            Delete squad
          </Button>
        </div>
      </Card>
      </div>
      </div>

      <p className="text-center text-[11px] font-bold text-ink-600">
        {realUser
          ? 'Changes are saved to the server. The host can delete the squad or transfer host.'
          : 'Demo mode stores squad changes on this device.'}
      </p>

      <ConfirmDialog
        open={confirm === 'leave'}
        onOpenChange={(open) => setConfirm(open ? 'leave' : null)}
        title="Leave this squad?"
        description="You can rejoin later if the squad is open."
        confirmLabel={busy ? 'Leaving…' : 'Leave'}
        confirmLoading={busy}
        destructive
        onConfirm={() => void finish('leave')}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(open) => setConfirm(open ? 'delete' : null)}
        title="Delete this squad?"
        description="This removes the squad for everyone. This cannot be undone."
        confirmLabel={busy ? 'Deleting…' : 'Delete'}
        confirmLoading={busy}
        destructive
        onConfirm={() => void finish('delete')}
      />
      <ConfirmDialog
        open={confirm === 'transfer'}
        onOpenChange={(open) => setConfirm(open ? 'transfer' : null)}
        title="Transfer host?"
        description="The selected member becomes host and you become a member."
        confirmLabel={busy ? 'Transferring…' : 'Transfer'}
        confirmLoading={busy}
        onConfirm={() => void finish('transfer')}
      />
    </main>
  )
}

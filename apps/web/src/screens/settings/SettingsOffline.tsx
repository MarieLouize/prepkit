import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, ProgressBar } from '../../components/ui'
import { Badge, EmptyState, ErrorState, PageHeader, toast } from '../../components/primitives'
import { Download, Trash2 } from '../../components/icons'
import { offlinePacks, type OfflinePack } from '../../data/account'
import { subjectMeta } from '../../data/subjects'
import { api, type ContentPack } from '../../lib/api'
import { useAuthStore } from '../../state/authStore'
import { useSettingsStore } from '../../state/settingsStore'

const CACHE_NAME = 'prepkit-packs'

function packKey(pack: ContentPack): string {
  return `${pack.subject}:${pack.tier}:${pack.edition}`
}

function packSize(bytes: number): number {
  return Math.max(0.1, Math.round((bytes / 1_048_576) * 10) / 10)
}

export default function SettingsOffline() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const installed = useSettingsStore((state) => state.offlinePacks)
  const setOfflinePack = useSettingsStore((state) => state.setOfflinePack)
  const [progress, setProgress] = useState<Record<string, number>>({})

  const packsQuery = useQuery({
    queryKey: ['content', 'packs'],
    queryFn: () => api.content.packs(),
    enabled: realUser,
  })

  const packs = packsQuery.data ?? []
  const usedMB = realUser
    ? packs
        .filter((pack) => installed[packKey(pack)])
        .reduce((sum, pack) => sum + packSize(pack.bytes), 0)
    : offlinePacks
        .filter((pack) => installed[pack.id])
        .reduce((sum, pack) => sum + pack.sizeMB, 0)

  async function downloadReal(pack: ContentPack) {
    const key = packKey(pack)
    if (progress[key] !== undefined) return
    setProgress((prev) => ({ ...prev, [key]: 20 }))
    try {
      const response = await fetch(pack.url)
      if (!response.ok) throw new Error(`Download failed (${response.status})`)
      if ('caches' in window) {
        const cache = await caches.open(CACHE_NAME)
        await cache.put(pack.url, response.clone())
      }
      setProgress((prev) => ({ ...prev, [key]: 100 }))
      setOfflinePack(key, true)
      toast.success(`${subjectMeta(pack.subject)?.name ?? pack.subject} pack saved for offline`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not download pack')
    } finally {
      setProgress((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  async function removePack(id: string, url?: string) {
    if (url && 'caches' in window) {
      try {
        const cache = await caches.open(CACHE_NAME)
        await cache.delete(url)
      } catch {
        // Cache cleanup is best-effort.
      }
    }
    setOfflinePack(id, false)
    toast.success('Pack removed')
  }

  function downloadDemo(pack: OfflinePack) {
    if (progress[pack.id] !== undefined) return
    setProgress((prev) => ({ ...prev, [pack.id]: 10 }))
    window.setTimeout(() => setProgress((prev) => ({ ...prev, [pack.id]: 55 })), 300)
    window.setTimeout(() => setProgress((prev) => ({ ...prev, [pack.id]: 100 })), 700)
    window.setTimeout(() => {
      setOfflinePack(pack.id, true)
      setProgress((prev) => {
        const next = { ...prev }
        delete next[pack.id]
        return next
      })
      toast.success(`${pack.subject} pack saved for offline (demo)`)
    }, 1100)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-3xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Offline packs"
        subtitle="Study without data. Downloads sync later."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Storage used</span>
          <span className="font-sans text-[20px]">
            {usedMB.toFixed(1)} MB
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-600">
          Keep the packs you need. Delete the rest to save space on your phone.
        </p>
      </Card>

      {realUser && packsQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading available packs…</p>
        </Card>
      )}

      {realUser && packsQuery.isError && (
        <Card>
          <ErrorState
            title="Could not load offline packs"
            description="Check your connection and try again."
            onRetry={() => void packsQuery.refetch()}
          />
        </Card>
      )}

      {realUser && !packsQuery.isLoading && !packsQuery.isError && packs.length === 0 && (
        <Card>
          <EmptyState
            icon={<Download size={26} aria-hidden="true" />}
            title="No packs published yet"
            description="Content packs will appear here once they are built and published."
          />
        </Card>
      )}

      {realUser && packs.length > 0 && (
        <div className="grid gap-3">
          {packs.map((pack) => {
            const key = packKey(pack)
            const saved = Boolean(installed[key])
            const pct = progress[key]
            const name = subjectMeta(pack.subject)?.name ?? pack.subject
            const size = packSize(pack.bytes)
            return (
              <Card key={key}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-sans text-[18px] text-ink-900">
                      {name} · {pack.tier === 'lite' ? 'Lite' : 'Full'}
                    </p>
                    <p className="lab">
                      v{pack.version} · {pack.edition} · {size} MB · {pack.questionCount} questions
                    </p>
                  </div>
                  {saved ? <Badge tone="leaf">Saved</Badge> : <Badge>Not saved</Badge>}
                </div>
                <p className="mt-1 text-sm text-ink-600">
                  {pack.topics.length} topics in this pack.
                </p>

                {pct !== undefined ? (
                  <div className="mt-3">
                    <ProgressBar value={pct} label={`${name} download`} />
                    <p className="lab mt-1">Downloading {pct}%</p>
                  </div>
                ) : (
                  <div className="mt-3">
                    {saved ? (
                      <Button
                        block
                        variant="neutral"
                        onClick={() => void removePack(key, pack.url)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Remove download
                      </Button>
                    ) : (
                      <Button block onClick={() => void downloadReal(pack)}>
                        <Download size={16} aria-hidden="true" />
                        Download pack
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {!realUser && (
        <div className="grid gap-3">
          {offlinePacks.map((pack) => {
            const saved = Boolean(installed[pack.id])
            const pct = progress[pack.id]
            return (
              <Card key={pack.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-sans text-[18px] text-ink-900">{pack.subject}</p>
                    <p className="lab">
                      v{pack.version} · {pack.sizeMB} MB
                    </p>
                  </div>
                  {saved ? <Badge tone="leaf">Saved</Badge> : <Badge>Not saved</Badge>}
                </div>
                <p className="mt-1 text-sm text-ink-600">{pack.description}</p>
                {pct !== undefined ? (
                  <div className="mt-3">
                    <ProgressBar value={pct} label={`${pack.subject} download`} />
                    <p className="lab mt-1">Downloading {pct}%</p>
                  </div>
                ) : (
                  <div className="mt-3">
                    {saved ? (
                      <Button
                        block
                        variant="neutral"
                        onClick={() => void removePack(pack.id)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Remove download
                      </Button>
                    ) : (
                      <Button block onClick={() => downloadDemo(pack)}>
                        <Download size={16} aria-hidden="true" />
                        Download pack
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <p className="text-center text-[11px] text-ink-600">
        {realUser
          ? 'Packs are cached on this device for offline use.'
          : 'Demo downloads are simulated locally.'}
      </p>
    </main>
  )
}

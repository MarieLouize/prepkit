import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, ProgressBar } from '../components/ui'
import { Badge, ErrorState, PageHeader, SegmentedControl, toast } from '../components/primitives'
import {
  Flame,
  GraduationCap,
  Medal,
  Target,
  Trophy,
  type LucideIcon,
} from '../components/icons'
import { achievements as initialAchievements } from '../data/mock'
import { api, type AchievementItem } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'

interface DisplayAchievement {
  id: string
  title: string
  description: string
  category: string
  icon?: string | null
  unlocked: boolean
  awardedAt?: string | null
  progress?: number
  target?: number
  reward?: number
  claimed?: boolean
}

const iconForCategory: Record<string, LucideIcon> = {
  progress: GraduationCap,
  mock: Target,
  streak: Flame,
  habit: Medal,
  mastery: Trophy,
  Academic: GraduationCap,
  Retention: Flame,
  Social: Trophy,
  Competitive: Trophy,
}

export default function Achievements() {
  const navigate = useNavigate()
  const addCoins = useAppStore((state) => state.addCoins)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [localItems, setLocalItems] = useState(initialAchievements)
  const [filter, setFilter] = useState('All')

  const achievementsQuery = useQuery({
    queryKey: ['achievements'],
    queryFn: api.achievements.list,
    enabled: realUser,
  })

  const items = useMemo<DisplayAchievement[]>(() => {
    if (!realUser) {
      return localItems.map((entry) => ({
        id: entry.id,
        title: entry.title,
        description: entry.description,
        category: entry.category,
        unlocked: entry.claimed,
        progress: entry.progress,
        target: entry.target,
        reward: entry.reward,
        claimed: entry.claimed,
      }))
    }
    return (achievementsQuery.data ?? []).map((item: AchievementItem) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      category: item.category,
      icon: item.icon,
      unlocked: item.unlocked,
      awardedAt: item.awardedAt,
    }))
  }, [achievementsQuery.data, localItems, realUser])

  const categories = useMemo(
    () => ['All', ...new Set(items.map((item) => item.category))],
    [items],
  )
  const visible = filter === 'All' ? items : items.filter((item) => item.category === filter)
  const unlockedCount = items.filter((item) => item.unlocked || item.claimed).length
  const claimable = items.filter(
    (item) => !item.claimed && (item.progress ?? 0) >= (item.target ?? Infinity),
  )

  function claim(id: string) {
    const item = localItems.find((entry) => entry.id === id)
    if (!item || item.claimed || item.progress < item.target) return
    setLocalItems((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, claimed: true } : entry)),
    )
    addCoins(item.reward)
    toast.success(`+${item.reward} gems`)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Achievements"
        subtitle={`${unlockedCount} of ${items.length} unlocked`}
        backLabel="Progress"
        onBack={() => navigate('/progress')}
      />

      {realUser && achievementsQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading achievements…</p>
        </Card>
      )}

      {realUser && achievementsQuery.isError && (
        <Card>
          <ErrorState
            title="Could not load achievements"
            description="Check your connection and try again."
            onRetry={() => void achievementsQuery.refetch()}
          />
        </Card>
      )}

      {!(realUser && (achievementsQuery.isLoading || achievementsQuery.isError)) && (
        <>
          <Card>
            <div className="flex items-center justify-between">
              <span className="lab">Progress</span>
              <span className="font-sans text-[20px]">
                {items.length > 0 ? Math.round((unlockedCount / items.length) * 100) : 0}%
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar
                value={items.length > 0 ? (unlockedCount / items.length) * 100 : 0}
                label="Achievements unlocked"
              />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-bold text-ink-600">
                {realUser
                  ? `${unlockedCount} unlocked automatically`
                  : claimable.length > 0
                    ? `${claimable.length} ready to claim`
                    : 'Keep practising to unlock more'}
              </span>
              <Medal size={18} className="text-ink-900" aria-hidden="true" />
            </div>
          </Card>

          <SegmentedControl
            label="Filter achievements"
            value={filter}
            onChange={setFilter}
            options={categories.slice(0, 4).map((category) => ({
              value: category,
              label: category === 'All' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1),
            }))}
          />

          <div className="grid gap-3 lg:grid-cols-2">
            {visible.map((item) => {
              const Icon = iconForCategory[item.category] ?? Trophy
              const target = item.target ?? 1
              const progress = item.progress ?? (item.unlocked ? 1 : 0)
              const pct = Math.min(100, (progress / Math.max(1, target)) * 100)
              const ready = !realUser && !item.claimed && progress >= target
              return (
                <Card key={item.id}>
                  <div className="flex items-start gap-3">
                    <span
                      className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-line bg-cream-200 text-[18px]"
                      aria-hidden="true"
                    >
                      {item.icon || <Icon size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-sans text-[17px] text-ink-900">{item.title}</p>
                        {item.unlocked || item.claimed ? (
                          <Badge tone="leaf">Unlocked</Badge>
                        ) : ready ? (
                          <Badge tone="butter">Ready</Badge>
                        ) : (
                          <Badge>{item.category}</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-ink-600">{item.description}</p>
                      {realUser ? (
                        <p className="mt-2 text-[11px] font-bold text-ink-600">
                          {item.awardedAt
                            ? `Earned ${new Date(item.awardedAt).toLocaleDateString()}`
                            : 'Not unlocked yet'}
                        </p>
                      ) : (
                        <>
                          <div className="mt-2 flex items-center justify-between text-[12px] font-bold text-ink-600">
                            <span>
                              {Math.min(progress, target)}/{target}
                            </span>
                            <span>+{item.reward} gems</span>
                          </div>
                          <div className="mt-1">
                            <ProgressBar value={pct} label={`${item.title} progress`} />
                          </div>
                          {ready && (
                            <div className="mt-3">
                              <Button block onClick={() => claim(item.id)}>
                                Claim +{item.reward}
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </main>
  )
}

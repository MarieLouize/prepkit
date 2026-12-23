import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, ProgressBar } from '../components/ui'
import {
  Avatar,
  Badge,
  BottomSheet,
  Chip,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  ListRow,
  PageHeader,
  ProgressRing,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  SkeletonCard,
  Spinner,
  StatCard,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
} from '../components/primitives'
import {
  Bell,
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Home,
  ListChecks,
  LogOut,
  Lock,
  Map,
  Search,
  Settings,
  Share2,
  Star,
  Target,
  Timer,
  Trophy,
  User,
  Users,
  WifiOff,
  X,
} from '../components/icons'
import { ROUTES } from '../routes'

const iconSet = [
  { name: 'Home', Icon: Home },
  { name: 'Search', Icon: Search },
  { name: 'Bell', Icon: Bell },
  { name: 'User', Icon: User },
  { name: 'Settings', Icon: Settings },
  { name: 'BookOpen', Icon: BookOpen },
  { name: 'Brain', Icon: Brain },
  { name: 'Target', Icon: Target },
  { name: 'Map', Icon: Map },
  { name: 'Timer', Icon: Timer },
  { name: 'Trophy', Icon: Trophy },
  { name: 'Users', Icon: Users },
  { name: 'Flame', Icon: Flame },
  { name: 'Star', Icon: Star },
  { name: 'Lock', Icon: Lock },
  { name: 'Clock', Icon: Clock },
  { name: 'WifiOff', Icon: WifiOff },
  { name: 'Check', Icon: Check },
  { name: 'X', Icon: X },
  { name: 'Share2', Icon: Share2 },
]

export default function KitchenSink() {
  const navigate = useNavigate()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [reminders, setReminders] = useState(true)
  const [dataSaver, setDataSaver] = useState(false)
  const [segment, setSegment] = useState<'week' | 'all'>('week')

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-5 px-5 pb-10 pt-5">
      <PageHeader
        title="Component kit"
        subtitle="Every S0 primitive, in one place."
        backLabel="Screens"
        onBack={() => navigate(ROUTES.gallery)}
      />

      <Card className="grid gap-3">
        <SectionHeader title="Buttons" caption="Primary, secondary, neutral, disabled" />
        <Button>Primary action</Button>
        <Button variant="secondary">Secondary action</Button>
        <Button variant="neutral">Neutral action</Button>
        <Button disabled>Disabled</Button>
        <div className="flex items-center gap-2">
          <IconButton label="Search">
            <Search size={20} aria-hidden="true" />
          </IconButton>
          <IconButton label="Notifications">
            <Bell size={20} aria-hidden="true" />
          </IconButton>
          <IconButton label="Settings">
            <Settings size={20} aria-hidden="true" />
          </IconButton>
        </div>
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Inputs" />
        <Input label="Name" placeholder="e.g. Tobi" hint="Shown on your profile" />
        <Input label="Email" placeholder="you@example.com" error="Enter a valid email" />
        <Textarea label="Note" placeholder="Write a quick note…" />
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Chips & segments" />
        <div className="flex flex-wrap gap-2">
          <Chip pressed>Biology</Chip>
          <Chip>English</Chip>
          <Chip>Chemistry</Chip>
        </div>
        <SegmentedControl
          label="Period"
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'week', label: 'This week' },
            { value: 'all', label: 'All time' },
          ]}
        />
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Switches" />
        <Switch
          checked={reminders}
          onCheckedChange={setReminders}
          label="Study reminders"
          description="A gentle nudge at 7pm."
        />
        <Switch checked={dataSaver} onCheckedChange={setDataSaver} label="Data saver" />
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Badges & avatars" />
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="leaf">Mastered</Badge>
          <Badge tone="blossom">Streak</Badge>
          <Badge tone="berry">Due</Badge>
          <Badge tone="sky">New</Badge>
        </div>
        <div className="flex items-center gap-3">
          <Avatar name="Ada Okoye" />
          <Avatar name="Tobi Lawal" size={48} tone="var(--pk-sub-english)" />
          <Avatar name="Zuri Ade" size={32} tone="var(--pk-sub-chem)" />
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Streak" value="12" hint="days" icon={<Flame size={18} aria-hidden="true" />} />
        <StatCard label="Gems" value="1.3k" hint="earned" />
        <StatCard label="Mastery" value="34%" hint="Biology" />
      </div>

      <Card className="grid gap-4">
        <SectionHeader title="Progress" />
        <ProgressBar value={62} label="Mastery" />
        <div className="flex justify-center">
          <ProgressRing value={72} />
        </div>
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Loading" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton />
        <Skeleton className="w-3/4" />
        <SkeletonCard />
        <div className="flex items-center gap-3">
          <Spinner />
          <span className="text-sm text-ink-600">Saving…</span>
        </div>
      </Card>

      <Card>
        <SectionHeader title="Tabs" />
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="topics">Topics</TabsTrigger>
            <TabsTrigger value="mocks">Mocks</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <p className="text-sm text-ink-600">Overview content.</p>
          </TabsContent>
          <TabsContent value="topics">
            <p className="text-sm text-ink-600">Topics content.</p>
          </TabsContent>
          <TabsContent value="mocks">
            <p className="text-sm text-ink-600">Mocks content.</p>
          </TabsContent>
        </Tabs>
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Dropdown" />
        <DropdownMenu>
          <DropdownMenuTrigger className="chip">Open menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem icon={<Map size={16} aria-hidden="true" />} onSelect={() => toast('Repeated Topics')}>
              Repeated Topics
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<ListChecks size={16} aria-hidden="true" />}
              onSelect={() => toast('Review queue')}
            >
              Review queue
            </DropdownMenuItem>
            <DropdownMenuItem
              destructive
              icon={<LogOut size={16} aria-hidden="true" />}
              onSelect={() => toast.success('Signed out (mock)')}
            >
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Dialogs & sheets" />
        <Button variant="secondary" onClick={() => setDialogOpen(true)}>
          Open dialog
        </Button>
        <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
          Open confirm
        </Button>
        <Button variant="secondary" onClick={() => setSheetOpen(true)}>
          Open bottom sheet
        </Button>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          title="Exam rules"
          description="Before you start a mock."
          footer={
            <Button block onClick={() => setDialogOpen(false)}>
              Got it
            </Button>
          }
        >
          <p className="text-sm text-ink-600">
            You can flag questions and come back before you submit.
          </p>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this mock?"
        description="This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => toast.success('Deleted (mock)')}
      />

      <BottomSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Choose subject"
        footer={
          <Button block onClick={() => setSheetOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="flex flex-wrap gap-2">
          <Chip pressed>Biology</Chip>
          <Chip>English</Chip>
          <Chip>Chemistry</Chip>
        </div>
      </BottomSheet>

      <Card className="grid gap-2">
        <SectionHeader title="Toasts" />
        <Button variant="neutral" onClick={() => toast.success('Progress saved')}>
          Success toast
        </Button>
        <Button variant="neutral" onClick={() => toast.error('Could not sync')}>
          Error toast
        </Button>
        <Button variant="neutral" onClick={() => toast('Offline — changes will sync')}>
          Info toast
        </Button>
      </Card>

      <Card>
        <SectionHeader title="Empty state" />
        <EmptyState
          icon={<BookOpen size={26} aria-hidden="true" />}
          title="No mocks yet"
          description="Your first mock will appear here."
          action={<Button onClick={() => toast('Start a mock (mock)')}>Start a mock</Button>}
        />
      </Card>

      <Card>
        <SectionHeader title="Error state" />
        <ErrorState
          description="We could not load your repeated topics."
          onRetry={() => toast('Retrying (mock)')}
        />
      </Card>

      <Card className="grid gap-2">
        <SectionHeader title="List rows" />
        <ListRow
          leading={<Avatar name="Biology" />}
          title="Biology"
          subtitle="34% complete"
          trailing={<ChevronRight size={18} aria-hidden="true" />}
          onClick={() => toast('Open Biology (mock)')}
        />
        <ListRow
          title="Review queue"
          subtitle="4 cards due"
          trailing={<Badge tone="berry">Due</Badge>}
        />
      </Card>

      <Card className="grid gap-3">
        <SectionHeader title="Icons" caption="lucide-react · 20px · stroke 2" />
        <div className="grid grid-cols-5 gap-2">
          {iconSet.map(({ name, Icon }) => (
            <div
              key={name}
              className="grid place-items-center gap-1 rounded-jf-sm border-2 border-line bg-paper-50 p-2"
            >
              <Icon size={20} aria-hidden="true" />
              <span className="text-[9px] font-bold text-ink-600">{name}</span>
            </div>
          ))}
        </div>
      </Card>

      <p className="text-center text-[11px] text-ink-600">
        S0 foundation · JAMB Focus tokens · accessible primitives
      </p>
    </main>
  )
}

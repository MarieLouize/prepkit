import type { Navigate, View } from '../nav'
import { BackLink } from '../components/ui'
import { ChevronRight } from '../components/icons'

const groups: { title: string; items: { view: View; label: string; note: string }[] }[] = [
  {
    title: 'Auth & onboarding',
    items: [
      { view: 'welcome', label: 'Welcome', note: 'Carousel, sign in, demo' },
      { view: 'signup', label: 'Sign up', note: 'Email/phone + terms' },
      { view: 'login', label: 'Log in', note: 'Password or demo account' },
      { view: 'verify', label: 'Verify OTP', note: '6-digit code + resend' },
      { view: 'forgotPassword', label: 'Forgot password', note: 'Send reset link' },
      { view: 'resetPassword', label: 'Reset password', note: 'Set a new password' },
      { view: 'join', label: 'Referral join', note: '?ref= invite landing' },
      { view: 'onboardingIdentity', label: 'Setup · Identity', note: 'Name, year, state' },
      { view: 'onboardingSubjects', label: 'Setup · Subjects', note: 'Subject combination' },
      { view: 'onboardingTarget', label: 'Setup · Target', note: 'Score and habit' },
      { view: 'onboardingReady', label: 'Setup · Ready', note: 'Summary + first action' },
    ],
  },
  {
    title: 'Core',
    items: [
      { view: 'home', label: 'Home', note: 'Dashboard, daily target, subjects' },
      { view: 'notifications', label: 'Notifications', note: 'Inbox, unread, mark all read' },
      { view: 'search', label: 'Search', note: 'Topics, lessons, screens' },
      { view: 'settings', label: 'Settings', note: 'Account, preferences, billing' },
    ],
  },
  {
    title: 'Diagnose & test',
    items: [
      { view: 'practice', label: 'Practice hub', note: 'Diagnostic, mocks, weak topics' },
      { view: 'diagnostic', label: 'Diagnostic intro', note: 'Start a diagnostic' },
      { view: 'result', label: 'Score card', note: 'Predicted score, share' },
      { view: 'simulator', label: 'Mock hub', note: 'Start a timed mock' },
      { view: 'mockHistory', label: 'Mock history', note: 'Scores and trend' },
      { view: 'review', label: 'Mock review', note: 'Score + every question' },
    ],
  },
  {
    title: 'Learn',
    items: [
      { view: 'marksMap', label: 'Repeated Topics', note: 'Topic yield × mastery' },
      { view: 'learnPath', label: 'Learn hub', note: 'Priority path + weak topics' },
      { view: 'lesson', label: 'Lesson', note: 'Concept, examples, traps' },
      { view: 'checkpoint', label: 'Checkpoint', note: 'Retrieval at lesson end' },
      { view: 'drill', label: 'Topic drill', note: '5-question practice' },
      { view: 'reviewQueue', label: 'Review queue', note: 'Spaced repetition' },
    ],
  },
  {
    title: 'Social & growth',
    items: [
      { view: 'squad', label: 'Squads hub', note: 'My squads + discover' },
      { view: 'squadDetail', label: 'Squad detail', note: 'Rank, roster, activity' },
      { view: 'squadMembers', label: 'Squad members', note: 'Roster + roles' },
      { view: 'squadSettings', label: 'Squad settings', note: 'Privacy, host actions' },
      { view: 'leaderboard', label: 'Leaderboard', note: 'National/state/school/squad' },
      { view: 'challenge', label: 'Challenge', note: 'Squad challenge landing' },
      { view: 'achievements', label: 'Achievements', note: 'Badges + claim rewards' },
      { view: 'referrals', label: 'Invite & earn', note: 'Referrals and milestones' },
    ],
  },
  {
    title: 'Account',
    items: [
      { view: 'profile', label: 'Profile', note: 'Stats, settings, links' },
      { view: 'settings', label: 'Settings hub', note: 'All settings groups' },
    ],
  },
  {
    title: 'Settings & billing',
    items: [
      { view: 'settingsAccount', label: 'Account settings', note: 'Name, year, state' },
      { view: 'settingsStudy', label: 'Study plan', note: 'Subjects and target' },
      { view: 'settingsNotifications', label: 'Notifications', note: 'Toggles + quiet hours' },
      { view: 'settingsPrivacy', label: 'Privacy & data', note: 'Visibility and export' },
      { view: 'settingsAppearance', label: 'Appearance & data', note: 'Data saver, motion' },
      { view: 'settingsOffline', label: 'Offline packs', note: 'Download and remove' },
      { view: 'settingsSubscription', label: 'Subscription', note: 'Manage plan' },
      { view: 'settingsHelp', label: 'Help & support', note: 'FAQ and contact' },
      { view: 'settingsAbout', label: 'About', note: 'Version and legal' },
      { view: 'settingsDanger', label: 'Sign out & data', note: 'Session and delete' },
      { view: 'subscription', label: 'Plans', note: 'Choose a plan' },
      { view: 'subscriptionCheckout', label: 'Checkout', note: 'Payment methods' },
      { view: 'subscriptionSuccess', label: 'Payment success', note: 'Receipt and unlock' },
      { view: 'subscriptionManage', label: 'Manage plan', note: 'Renewal and cancel' },
      { view: 'parent', label: 'Parent view', note: 'Premium progress report' },
    ],
  },
  {
    title: 'Legal & support',
    items: [
      { view: 'about', label: 'About', note: 'Mission and approach' },
      { view: 'help', label: 'Help center', note: 'FAQ and contact' },
      { view: 'feedback', label: 'Feedback', note: 'Bug, idea or complaint' },
      { view: 'privacy', label: 'Privacy', note: 'Data and rights' },
      { view: 'terms', label: 'Terms', note: 'Usage and billing' },
      { view: 'disclaimer', label: 'Disclaimer', note: 'Independence notice' },
      { view: 'changelog', label: 'Changelog', note: 'What’s new' },
    ],
  },
  {
    title: 'System & states',
    items: [
      { view: 'notFound', label: '404', note: 'Page not found' },
      { view: 'error', label: 'Error', note: 'Something broke' },
      { view: 'offline', label: 'Offline', note: 'No connection' },
      { view: 'maintenance', label: 'Maintenance', note: 'Scheduled downtime' },
      { view: 'unauthorized', label: 'Unauthorized', note: '403 / locked' },
    ],
  },
  {
    title: 'Dev tools',
    items: [
      { view: 'kitchenSink', label: 'Component kit', note: 'Every S0 primitive' },
      { view: 'gallery', label: 'Screen index', note: 'This page' },
    ],
  },
]

export default function Gallery({
  onNavigate,
  onBack,
}: {
  onNavigate: Navigate
  onBack: () => void
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <BackLink label="Home" onClick={onBack} />

      <div>
        <p className="lab">Frontend mocks</p>
        <h1 className="mt-1 text-[28px]">All screens</h1>
        <p className="mt-1 text-sm text-ink-600">
          Tap any screen to inspect it. No backend, data is mocked.
        </p>
      </div>

      {groups.map((group) => (
        <section key={group.title} className="grid gap-3">
          <h2 className="text-[18px]">{group.title}</h2>
          {group.items.map((item) => (
            <button
              key={item.view}
              type="button"
              className="sc"
              style={{ background: 'var(--pk-mint-50)' }}
              onClick={() => onNavigate(item.view)}
            >
              <span className="bd" aria-hidden="true">
                {item.label.charAt(0)}
              </span>
              <span className="t">
                <b>{item.label}</b>
                <span>{item.note}</span>
              </span>
              <span className="pc">
                <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
          ))}
        </section>
      ))}
    </main>
  )
}

# PrepKit — Global Components & Design Foundation

**Version:** 0.1 · **Status:** Planning → built in S0
**Reference:** AcePadi component audit + JAMB Focus design system (`docs/design.md`).

AcePadi proves the *patterns* but has almost no reusable primitives — every modal, dropdown and tab is hand-rolled. PrepKit should close that gap with a small, accessible, token-driven component library so pages are composed, not copy-pasted.

---

## 1. Principles

1. **Primitives over page-local markup.** Every page composes from this library.
2. **Accessible by default.** Focus trap, Esc, `aria-*`, 44px targets, visible focus.
3. **Lightweight.** No 3D, no chart libs, no framer-motion by default; CSS transitions only (respect `prefers-reduced-motion`).
4. **Token-driven.** Only JAMB Focus colors/radii/spacing; icons inherit `currentColor`.
5. **Offline-aware.** Components degrade gracefully with no network (cached data, queued actions).

---

## 2. Provider stack (app root)

```
<ErrorBoundary fallback="/error">
  <QueryClientProvider>          // TanStack Query, offline retry rules
    <BrowserRouter>
      <AuthProvider>             // Supabase session (later)
        <ToastProvider>          // sonner
          <OfflineProvider>      // online status + queue drain
            <App />
```

Plus: `<InstallPrompt/>`, `<OfflineBanner/>`, `<ScrollRestoration/>`.

---

## 3. Component catalog

Priority: **P0** = S0 foundation (needed by every page) · **P1** = used by multiple sections · **P2** = later/polish.

### 3.1 Layout & navigation
| Component | Pri | API / behavior | AcePadi ref | PrepKit notes |
|---|---|---|---|---|
| `AppLayout` | P0 | Top bar + `<Outlet/>` + bottom tabs + offline banner | `AppShell` | Tabs only on home/practice/learn/tops |
| `AuthLayout` | P0 | Minimal centered shell | `GuestShell` | Welcome/login/onboarding |
| `FlowLayout` | P0 | Back header + content, no tabs | `AppShell variant=narrow` | Lessons, simulator, review |
| `BareLayout` | P0 | Full-screen, no chrome | FS routes | Simulator, error, offline |
| `PageShell` | P0 | Padding, max-width, safe-area, scroll | — | Standard page wrapper |
| `PageHeader` | P0 | title, back, actions, progress | `TopBar` | One header API everywhere |
| `BottomTabs` | P0 | Home/Practice/Learn/Tops, active state, badge | `BottomNavPill` | Lucide icons |
| `BackLink` | P0 | `← label` consistent back control | inline `lnk` | Replaces `◂` text |
| `SectionHeader` | P0 | title + caption + action | — | Consistent list headers |
| `Stepper` | P1 | dots/progress for onboarding | `StepDots` | 4 setup steps |
| `ProfileMenu` | P1 | avatar → sheet with links | `HamburgerMenu` | Profile, settings, sign out |

### 3.2 Feedback & overlays
| Component | Pri | API / behavior | AcePadi ref | Notes |
|---|---|---|---|---|
| `Toaster` + `toast()` | P0 | success/error/info/undo, queue | sonner `Toaster` | Use **sonner**, token-styled |
| `Dialog` | P0 | modal, focus trap, Esc, scrim | hand-rolled modals | Radix Dialog |
| `ConfirmDialog` | P0 | title/desc/confirm/cancel, destructive | `ExitConfirmationModal` | Exit/submit/delete |
| `BottomSheet` | P0 | slide-up, grabber, scroll lock | `WeeklyTargetSheet` | Pickers, filters, share |
| `Drawer` | P1 | side panel | `HamburgerMenu` | Desktop nav |
| `DropdownMenu` | P0 | items, icons, destructive, keyboard | none (hand-rolled) | Radix DropdownMenu |
| `Popover` | P1 | anchored content | `ConceptHoverCard` | Radix Popover |
| `Tooltip` | P1 | hover/focus label | `StreakPill` | Radix Tooltip |
| `Tabs` | P0 | roving focus, URL sync optional | none | Radix Tabs |
| `SegmentedControl` | P0 | 2–4 options, `aria-pressed` | inline chips | Period/scope filters |
| `ShareSheet` | P1 | native share, copy, WhatsApp/X | `ShareModal` | Drop poster/QR for MVP |
| `CommandPalette` | P1 | Cmd+K search/actions | `SearchOverlay` | `cmdk` or custom |
| `InstallPrompt` | P2 | "Add to home screen" | — | PWA |
| `OfflineBanner` | P0 | "Offline — changes will sync" | — | Global |

### 3.3 Inputs & forms
| Component | Pri | API | AcePadi ref | Notes |
|---|---|---|---|---|
| `Button` | P0 | primary/secondary/neutral/ghost/danger, sm/md/lg, block, loading | `AnimatedButton` | Enforce usage |
| `IconButton` | P0 | icon + `aria-label`, 44px | inline | Lucide |
| `Input` | P0 | label, hint, error, prefix/suffix | inline | Accessible |
| `Textarea` | P0 | label, counter | inline | Feedback/notes |
| `Select` | P1 | native-first, styled | native `<select>` | Radix Select later |
| `Checkbox` / `Radio` | P1 | label, description | inline | Subject pickers |
| `Switch` | P0 | on/off, label, description | `Toggle` | Radix Switch |
| `Chip` | P0 | toggle, removable | `Chip` | Filters, subjects |
| `OtpInput` | P1 | 6 digits, paste, resend | — | Verify |
| `SearchInput` | P0 | debounce, clear, icon | inline | Search |
| `FormField` | P1 | label + error + help wrapper | — | Consistency |
| `Slider` | P2 | range | — | Withdrawals (later) |

### 3.4 Data display
| Component | Pri | API | AcePadi ref | Notes |
|---|---|---|---|---|
| `Card` | P0 | surface, padding, optional pressable | `PhysicalSurface` | One surface only |
| `StatCard` | P0 | label, value, hint, icon, trend | `ScholarStatsBanner` | Profile/home |
| `StatGrid` | P0 | 2–3 stat cards | dashboard stats | — |
| `Badge` | P0 | tone, size | `Badge` | Status/labels |
| `Avatar` | P0 | initials, image, size | `Avatar` | Profile/squad |
| `ProgressBar` | P0 | value, label, tone | `ProgressBar` | Mastery/score |
| `ProgressRing` | P1 | value, size, label | `SectorAvatar` | Score/readiness |
| `Skeleton` | P0 | text/card/list variants | `LoadingSkeleton` | Every loading state |
| `Spinner` | P0 | inline/full | `SmileyLoader` | One standard loader |
| `EmptyState` | P0 | icon, title, description, action | `EmptyState` | Every list |
| `ErrorState` | P0 | message, retry, details | `FatalErrorPage` | Inline error |
| `ListRow` | P0 | leading, title, subtitle, trailing, pressable | many | Lists/settings |
| `Divider` | P0 | hairline | — | — |
| `Accordion` | P1 | FAQ/settings groups | none | Radix Accordion |
| `Table` | P2 | simple data table | none | Dev/admin only |
| `Pagination` | P2 | prev/next/pages | admin inline | History lists |
| `BarChart` | P1 | tiny SVG/CSS bars | `WeeklyBarChart` | Score trend |
| `Heatmap` | P2 | topic × year | none | Marks Map detail |
| `Countdown` | P1 | days/hrs/min to exam | — | Home/mock |

### 3.5 Learning-specific
| Component | Pri | API | Notes |
|---|---|---|---|
| `QuestionCard` | P0 | stem, options slot, meta | Diagnostic/mock/drill |
| `OptionButton` | P0 | A–D, selected/correct/wrong, disabled | Lucide Check/X |
| `FeedbackCard` | P0 | correct/incorrect, explanation, reward | "Why" card |
| `ScoreCard` | P0 | predicted, range, percentile, share | Diagnostic/mock result |
| `TopicRow` | P0 | yield, mastery, trend, pressable | Marks Map |
| `LessonSection` | P0 | heading + body + optional callout | Lesson |
| `Callout` | P0 | info/trap/tip tones | JAMB framing |
| `QuestionPalette` | P1 | numbered grid, answered/flagged/current | Simulator |
| `Timer` | P1 | mm:ss, warning/critical states | Simulator |
| `ReviewCard` | P1 | due, stem, reveal answer, "got it" | Review queue |
| `SquadRow` | P1 | rank, avatar, name, gems, "you" | Squad/leaderboard |
| `PlanCard` | P1 | name, price, features, select | Subscription |
| `OfflinePackRow` | P2 | subject, size, download/delete, progress | Offline packs |

### 3.6 System
| Component | Pri | Notes |
|---|---|---|
| `ErrorBoundary` | P0 | falls back to `/error`, dev details |
| `RouteError` | P0 | router `errorElement` |
| `NotFound` | P0 | 404 + popular links |
| `OfflinePage` | P0 | cached shortcuts + retry |
| `MaintenancePage` | P0 | status copy |
| `UnauthorizedPage` | P0 | 403 + recovery |
| `NetworkStatus` | P0 | online/offline context hook |
| `useOfflineQueue` | P0 | queued writes drain on reconnect |
| `useScrollLock` | P0 | dialogs/sheets |
| `cn()` | P0 | clsx + tailwind-merge helper |

---

## 4. Icon system — lucide-react

Installed: `lucide-react`.

### Rules
- **Named imports only** (tree-shakeable): `import { ChevronLeft, Check, X } from 'lucide-react'`.
- **Sizes:** `16` compact/inline · `20` default · `24` nav/header/CTA · `28–32` hero only.
- **Stroke:** `2` default; `1.75` for dense lists if needed. Never mix arbitrarily.
- **Color:** inherit `currentColor`; set via token class (`text-forest-800`, `text-berry-500`). Evergreen `aria-hidden` for decorative.
- **Icon-only buttons** must have `aria-label` and a 44px hit area.
- **State pairing:** correct/incorrect always icon **plus** word ("Correct" / "Not quite"), never color alone.
- **No emoji as UI icons.** Emoji allowed only for illustration/brand (mascot, reward art).
- **Custom artifacts stay custom:** `GemIcon` and `CoinIcon` are product artwork, not generic icons.

### Curated icon set (by area)
| Area | Icons |
|---|---|
| Nav | `Home`, `PenLine` (practice), `BookOpen` (learn), `Trophy` (tops) |
| Direction | `ArrowLeft`, `ArrowRight`, `ChevronLeft`, `ChevronRight`, `ChevronDown` |
| Actions | `Check`, `X`, `Plus`, `Minus`, `Search`, `Share2`, `Copy`, `Download`, `Upload`, `Trash2`, `Pencil`, `Filter` |
| Status | `AlertTriangle`, `Info`, `CircleCheck`, `CircleX`, `WifiOff`, `LoaderCircle`, `Clock`, `Flame` |
| Learning | `BookOpen`, `Brain`, `Target`, `Map`, `ClipboardList`, `ListChecks`, `Lightbulb`, `GraduationCap` |
| Account | `User`, `Settings`, `Bell`, `Shield`, `CreditCard`, `LogOut`, `Moon`, `Sun`, `Smartphone` |
| Social | `Users`, `UserPlus`, `Crown`, `Medal`, `Swords` (challenge), `MessageCircle` |
| System | `Lock`, `Unlock`, `RefreshCw`, `ExternalLink`, `CircleHelp`, `Bug`, `Star` |

### Migration in S0
Replace current ad-hoc glyphs (`◂`, `✓`, `✕`, `⌂`, `✎`, `◔`, `♛`, `🔥`, `⚑`) with the set above in shared components and each rebuilt page. Keep `GemIcon`/`CoinIcon`.

---

## 5. Dependencies to add (per section)

| Package | Section | Purpose |
|---|---|---|
| `lucide-react` | done | Icons |
| `sonner` | S0 | Toasts |
| `@radix-ui/react-dialog` | S0 | Dialog/Confirm |
| `@radix-ui/react-dropdown-menu` | S0 | Menus |
| `@radix-ui/react-tabs` | S0 | Tabs |
| `@radix-ui/react-switch` | S0 | Switches |
| `@radix-ui/react-tooltip` | S1 | Tooltips |
| `@radix-ui/react-popover` | S1 | Popovers |
| `@radix-ui/react-accordion` | S2 | FAQ/settings |
| `@radix-ui/react-select` | S2 | Select (native fallback first) |
| `cmdk` | S2 | Command palette |
| `clsx` + `tailwind-merge` | S0 | `cn()` |

All are tree-shakeable and style-free; keep the visual language in JAMB Focus tokens. Re-evaluate bundle size after S0 (target: initial JS ≤ 150 KB gzip).

---

## 6. S0 build order

1. `cn()`, tokens, icon set, `Button`/`IconButton`/`Input`/`Chip`/`Switch`.
2. `Card`, `StatCard`, `Badge`, `Avatar`, `ProgressBar`, `Skeleton`, `Spinner`, `EmptyState`, `ErrorState`, `ListRow`.
3. `Dialog`, `ConfirmDialog`, `BottomSheet`, `DropdownMenu`, `Tabs`, `SegmentedControl`, `Toaster`.
4. `AppLayout`, `AuthLayout`, `FlowLayout`, `BareLayout`, `PageShell`, `PageHeader`, `BackLink`, `BottomTabs`, `OfflineBanner`.
5. Guards + router + `/404`, `/error`, `/offline`, `/maintenance`, `/unauthorized`.
6. `/dev/components` kitchen sink + `/dev/screens` gallery; migrate shared icons.

**Definition of done:** every primitive is in the kitchen sink, keyboard-accessible, token-only, offline-tolerant, and the build stays within budget.

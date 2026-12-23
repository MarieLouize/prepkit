import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import AppMenu from '../components/AppMenu'
import BottomTabs from '../components/BottomTabs'
import DesktopSidebar from '../components/DesktopSidebar'
import TopNav from '../components/TopNav'
import { OfflineBanner } from '../components/OfflineBanner'
import type { Tab } from '../nav'

const practicePaths = ['/practice', '/mock', '/review', '/papers']
const learnPaths = ['/learn', '/lesson', '/drill']
const progressPaths = ['/progress', '/marks-map', '/leaderboard', '/achievements']

function activeTab(pathname: string): Tab {
  if (practicePaths.some((path) => pathname.startsWith(path))) return 'practice'
  if (learnPaths.some((path) => pathname.startsWith(path))) return 'learn'
  if (progressPaths.some((path) => pathname.startsWith(path))) return 'progress'
  return 'home'
}

export default function AppLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  function changeTab(tab: Tab) {
    if (tab === 'home') navigate('/home')
    else if (tab === 'learn') navigate('/learn')
    else if (tab === 'practice') navigate('/practice')
    else navigate('/progress')
  }

  return (
    <>
      <OfflineBanner />
      <DesktopSidebar />
      <div className="lg:pl-64">
        <TopNav onOpenMenu={() => setMenuOpen(true)} />
        <Outlet />
      </div>
      <BottomTabs
        active={activeTab(pathname)}
        onChange={changeTab}
        onOpenMenu={() => setMenuOpen(true)}
        menuOpen={menuOpen}
      />
      <AppMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  )
}

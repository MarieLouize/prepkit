import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import AppMenu from '../components/AppMenu'
import DesktopSidebar from '../components/DesktopSidebar'
import { OfflineBanner } from '../components/OfflineBanner'
import TopNav from '../components/TopNav'
import { useAuthStore } from '../state/authStore'

export function AuthLayout() {
  return (
    <>
      <Outlet />
    </>
  )
}

export function FlowLayout() {
  const status = useAuthStore((state) => state.status)
  const authenticated = status === 'authenticated'
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      {authenticated && <OfflineBanner />}
      <DesktopSidebar />
      <div className={authenticated ? 'lg:pl-64' : undefined}>
        {authenticated && <TopNav onOpenMenu={() => setMenuOpen(true)} />}
        <Outlet />
      </div>
      {authenticated && <AppMenu open={menuOpen} onOpenChange={setMenuOpen} />}
    </>
  )
}

export function BareLayout() {
  return (
    <>
      <Outlet />
    </>
  )
}

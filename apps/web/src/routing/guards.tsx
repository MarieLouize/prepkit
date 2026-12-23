import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../state/authStore'
import { ROUTES } from '../routes'

export function RootRedirect() {
  const status = useAuthStore((state) => state.status)
  const setupComplete = useAuthStore((state) => state.setupComplete)

  if (status === 'authenticated') {
    return <Navigate to={setupComplete ? ROUTES.home : ROUTES.onboardingIdentity} replace />
  }
  return <Navigate to={ROUTES.welcome} replace />
}

export function GuestOnly() {
  const status = useAuthStore((state) => state.status)
  const setupComplete = useAuthStore((state) => state.setupComplete)

  if (status === 'authenticated') {
    return <Navigate to={setupComplete ? ROUTES.home : ROUTES.onboardingIdentity} replace />
  }
  return <Outlet />
}

export function RequireAuth() {
  const status = useAuthStore((state) => state.status)
  const setupComplete = useAuthStore((state) => state.setupComplete)

  if (status !== 'authenticated') {
    return <Navigate to={ROUTES.login} replace />
  }
  if (!setupComplete) {
    return <Navigate to={ROUTES.onboardingIdentity} replace />
  }
  return <Outlet />
}

export function RequireSetup() {
  const status = useAuthStore((state) => state.status)
  const setupComplete = useAuthStore((state) => state.setupComplete)

  if (status !== 'authenticated') {
    return <Navigate to={ROUTES.login} replace />
  }
  if (setupComplete) {
    return <Navigate to={ROUTES.home} replace />
  }
  return <Outlet />
}

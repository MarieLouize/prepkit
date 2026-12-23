import { useEffect } from 'react'
import { useSettingsStore, type ThemePreference } from '../state/settingsStore'

export function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  return preference === 'light' ? 'light' : 'dark'
}

export function applyTheme(resolved: 'light' | 'dark'): void {
  const root = document.documentElement
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#16151A' : '#FAF4E9')
}

export function useResolvedTheme(): 'light' | 'dark' {
  const preference = useSettingsStore((state) => state.theme)
  const resolved = resolveTheme(preference)
  useEffect(() => {
    applyTheme(resolved)
  }, [resolved])
  return resolved
}

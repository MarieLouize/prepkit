import { supabase } from './supabase'

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

function callbackUrl(path: string) {
  return `${window.location.origin}${path}`
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callbackUrl('/auth/callback') },
  })
  if (error) throw error
  return data
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await client().auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function signInWithGoogle(redirectTo = callbackUrl('/auth/callback')) {
  const { data, error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  })
  if (error) throw error
  return data
}

export async function verifySignUpOtp(email: string, token: string) {
  const { data, error } = await client().auth.verifyOtp({ email, token, type: 'signup' })
  if (error) throw error
  return data
}

export async function resendSignUpEmail(email: string) {
  const { error } = await client().auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: callbackUrl('/auth/callback') },
  })
  if (error) throw error
}

export async function requestPasswordReset(email: string) {
  const { error } = await client().auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl('/reset-password'),
  })
  if (error) throw error
}

export async function updatePassword(password: string) {
  const { error } = await client().auth.updateUser({ password })
  if (error) throw error
}

export async function signOut() {
  const { error } = await client().auth.signOut()
  if (error) throw error
}

export async function currentSession() {
  const { data, error } = await client().auth.getSession()
  if (error) throw error
  return data.session
}

export async function exchangeCodeForSession(code: string) {
  const { data, error } = await client().auth.exchangeCodeForSession(code)
  if (error) throw error
  return data
}

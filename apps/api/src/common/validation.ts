import { BadRequestException } from '@nestjs/common'
import type { AttemptMode, SubjectCode } from '@prepkit/shared'

export const SUBJECT_CODES: SubjectCode[] = ['ENG', 'BIO', 'CHE', 'PHY', 'MAT', 'ECO', 'GOV', 'LIT', 'AGR']
export const ATTEMPT_MODES: AttemptMode[] = ['diagnostic', 'drill', 'mock', 'srs', 'daily', 'checkpoint', 'review']
export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'] as const

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isSubjectCode(value: unknown): value is SubjectCode {
  return typeof value === 'string' && (SUBJECT_CODES as string[]).includes(value)
}

export function isAttemptMode(value: unknown): value is AttemptMode {
  return typeof value === 'string' && (ATTEMPT_MODES as string[]).includes(value)
}

export function requireRecord(value: unknown, field = 'body'): Record<string, unknown> {
  if (!isRecord(value)) throw new BadRequestException(`${field} must be an object`)
  return value
}

export function requireString(value: unknown, field: string, min = 1, max = 5000): string {
  if (typeof value !== 'string') throw new BadRequestException(`${field} must be a string`)
  const trimmed = value.trim()
  if (trimmed.length < min || trimmed.length > max) {
    throw new BadRequestException(`${field} must be between ${min} and ${max} characters`)
  }
  return trimmed
}

export function optionalString(value: unknown, field: string, max = 5000): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') throw new BadRequestException(`${field} must be a string`)
  const trimmed = value.trim()
  if (trimmed.length > max) throw new BadRequestException(`${field} is too long`)
  return trimmed
}

export function requireInt(value: unknown, field: string, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new BadRequestException(`${field} must be an integer between ${min} and ${max}`)
  }
  return n
}

export function optionalInt(value: unknown, field: string, min: number, max: number): number | undefined {
  if (value === undefined || value === null) return undefined
  return requireInt(value, field, min, max)
}

export function normalizeTimestamp(value: unknown, field = 'timestamp'): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) throw new BadRequestException(`${field} is invalid`)
    return date.toISOString()
  }
  if (typeof value === 'string' && value.trim()) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) throw new BadRequestException(`${field} is invalid`)
    return date.toISOString()
  }
  throw new BadRequestException(`${field} is required`)
}

export function normalizeChoice(value: unknown, field = 'chosen'): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') throw new BadRequestException(`${field} must be a letter`)
  const upper = value.trim().toUpperCase()
  if (!(OPTION_KEYS as readonly string[]).includes(upper)) {
    throw new BadRequestException(`${field} must be one of A, B, C, D, E`)
  }
  return upper
}

export function lagosDateKey(input: number | Date | string = Date.now()): string {
  const ms = typeof input === 'number' ? input : input instanceof Date ? input.getTime() : Date.parse(input)
  return new Date(ms + 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function lagosMonthStartIso(): string {
  const lagosNow = new Date(Date.now() + 60 * 60 * 1000)
  const year = lagosNow.getUTCFullYear()
  const month = String(lagosNow.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}-01T00:00:00+01:00`
}

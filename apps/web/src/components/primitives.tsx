import { useState } from 'react'
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import { cn } from '../lib/cn'
import { AlertTriangle, Check, ChevronDown, Eye, EyeOff, LoaderCircle, X } from './icons'
import { BackLink, Button, Card } from './ui'

export { toast } from './Toaster'

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn('pk-icon-btn', className)}
      {...props}
    >
      {children}
    </button>
  )
}

export function Input({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  hint?: string
  error?: string
}) {
  const fieldId = id ?? props.name
  return (
    <label className="grid gap-1" htmlFor={fieldId}>
      {label && <span className="lab">{label}</span>}
      <input
        id={fieldId}
        className={cn('pk-input', error && 'border-coral-700', className)}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error ? (
        <span className="text-[12px] font-bold text-coral-700">{error}</span>
      ) : hint ? (
        <span className="text-[12px] text-ink-600">{hint}</span>
      ) : null}
    </label>
  )
}

export function PasswordInput({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: string
  hint?: string
  error?: string
}) {
  const [visible, setVisible] = useState(false)
  const fieldId = id ?? props.name
  return (
    <label className="grid gap-1" htmlFor={fieldId}>
      {label && <span className="lab">{label}</span>}
      <span className="relative block">
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          className={cn('pk-input pr-12', error && 'border-coral-700', className)}
          aria-invalid={error ? true : undefined}
          {...props}
        />
        <button
          type="button"
          className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-600"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </span>
      {error ? (
        <span className="text-[12px] font-bold text-coral-700">{error}</span>
      ) : hint ? (
        <span className="text-[12px] text-ink-600">{hint}</span>
      ) : null}
    </label>
  )
}

export function SelectMenu({
  label,
  ariaLabel,
  hint,
  error,
  id,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
}: {
  label?: string
  ariaLabel?: string
  hint?: string
  error?: string
  id?: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}) {
  const selected = options.find((option) => option.value === value)
  return (
    <div className="grid gap-1">
      {label && <span className="lab">{label}</span>}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-label={ariaLabel ?? label}
            aria-haspopup="listbox"
            className={cn(
              'pk-input flex items-center justify-between gap-2 text-left',
              error && 'border-coral-700',
              disabled && 'opacity-50',
            )}
          >
            <span className={cn('truncate', !selected && 'text-ink-600 opacity-70')}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronDown size={18} className="flex-none text-ink-600" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {options.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onSelect={() => onChange(option.value)}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span>{option.label}</span>
                {option.value === value && <Check size={14} aria-hidden="true" />}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? (
        <span className="text-[12px] font-bold text-coral-700">{error}</span>
      ) : hint ? (
        <span className="text-[12px] text-ink-600">{hint}</span>
      ) : null}
    </div>
  )
}

function padTime(value: number): string {
  return String(value).padStart(2, '0')
}

export function TimeSelect({
  label,
  value,
  onChange,
  hint,
}: {
  label?: string
  value: string
  onChange: (value: string) => void
  hint?: string
}) {
  const [rawHour = '00', rawMinute = '00'] = value.split(':')
  const hour = padTime(Math.min(23, Math.max(0, Number(rawHour) || 0)))
  const minute = padTime(Math.min(59, Math.max(0, Number(rawMinute) || 0)))
  const hours = Array.from({ length: 24 }, (_, i) => ({
    value: padTime(i),
    label: padTime(i),
  }))
  const minutes = Array.from({ length: 60 }, (_, i) => ({
    value: padTime(i),
    label: padTime(i),
  }))
  return (
    <div className="grid gap-1">
      {label && <span className="lab">{label}</span>}
      <div className="grid grid-cols-2 gap-2">
        <SelectMenu
          ariaLabel={`${label ?? 'Time'} hour`}
          value={hour}
          options={hours}
          onChange={(nextHour) => onChange(`${nextHour}:${minute}`)}
        />
        <SelectMenu
          ariaLabel={`${label ?? 'Time'} minute`}
          value={minute}
          options={minutes}
          onChange={(nextMinute) => onChange(`${hour}:${nextMinute}`)}
        />
      </div>
      {hint && <span className="text-[12px] text-ink-600">{hint}</span>}
    </div>
  )
}

export function Disclosure({
  question,
  children,
  className,
}: {
  question: ReactNode
  children: ReactNode
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className={cn('rounded-jf-md border-2 border-line bg-paper-50', className)}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 p-3 text-left text-sm font-bold text-ink-900"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{question}</span>
        <ChevronDown
          size={18}
          className="flex-none"
          style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 200ms' }}
          aria-hidden="true"
        />
      </button>
      {open && <div className="border-t border-cream-200 p-3 text-sm text-ink-600">{children}</div>}
    </div>
  )
}

export function Textarea({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  hint?: string
  error?: string
}) {
  const fieldId = id ?? props.name
  return (
    <label className="grid gap-1" htmlFor={fieldId}>
      {label && <span className="lab">{label}</span>}
      <textarea
        id={fieldId}
        className={cn('pk-textarea', error && 'border-coral-700', className)}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error ? (
        <span className="text-[12px] font-bold text-coral-700">{error}</span>
      ) : hint ? (
        <span className="text-[12px] text-ink-600">{hint}</span>
      ) : null}
    </label>
  )
}

export function Chip({
  pressed,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return <button type="button" className={cn('chip', className)} aria-pressed={pressed} {...props} />
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
}: {
  checked: boolean
  onCheckedChange: (value: boolean) => void
  label?: string
  description?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      {(label || description) && (
        <div>
          {label && <p className="font-bold text-ink-900">{label}</p>}
          {description && <p className="text-sm text-ink-600">{description}</p>}
        </div>
      )}
      <SwitchPrimitive.Root
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="pk-switch"
        aria-label={label}
      >
        <SwitchPrimitive.Thumb className="pk-switch-thumb" />
      </SwitchPrimitive.Root>
    </div>
  )
}

const badgeTones: Record<string, string> = {
  neutral: 'var(--pk-cream-200)',
  leaf: 'var(--pk-mint-300)',
  blossom: 'var(--pk-coral-300)',
  berry: 'var(--pk-coral-100)',
  sky: 'var(--pk-sky-300)',
  butter: 'var(--pk-butter-300)',
  lime: 'var(--pk-lime-300)',
  lilac: 'var(--pk-lilac-300)',
  peach: 'var(--pk-peach-300)',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: keyof typeof badgeTones
  children: ReactNode
  className?: string
}) {
  return (
    <span className={cn('pk-badge', className)} style={{ background: badgeTones[tone] }}>
      {children}
    </span>
  )
}

export function Avatar({
  name,
  size = 40,
  tone = 'var(--pk-sub-bio)',
  className,
}: {
  name: string
  size?: number
  tone?: string
  className?: string
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <span
      className={cn('pk-avatar', className)}
      style={{ width: size, height: size, background: tone, fontSize: Math.round(size * 0.38) }}
      aria-label={name}
    >
      {initials}
    </span>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  className,
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  className?: string
}) {
  return (
    <Card className={cn('text-center', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="lab">{label}</span>
        {icon}
      </div>
      <div className="mt-1 font-sans text-[24px] leading-none text-ink-900">{value}</div>
      {hint && <div className="mt-1 text-[11px] font-bold text-ink-600">{hint}</div>}
    </Card>
  )
}

export function ProgressRing({
  value,
  size = 120,
  stroke = 12,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  label?: ReactNode
}) {
  const pct = Math.max(0, Math.min(100, value))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--pk-cream-200)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--pk-mint-300)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {label ?? <span className="font-sans text-[22px] text-ink-900">{Math.round(pct)}%</span>}
      </div>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('pk-skeleton h-4 w-full', className)} aria-hidden="true" />
}

export function SkeletonCard() {
  return (
    <Card className="grid gap-4" aria-busy="true" aria-label="Loading content">
      <div className="flex items-center gap-3">
        <Skeleton className="h-11 w-11 flex-none rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="grid gap-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
      </div>
      <Skeleton className="h-9 w-1/3 rounded-full" />
    </Card>
  )
}

export function Spinner({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <LoaderCircle
      size={size}
      className={cn('animate-spin text-ink-900', className)}
      aria-label="Loading"
    />
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-10 text-center">
      {icon && (
        <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-line bg-cream-200">
          {icon}
        </div>
      )}
      <h3 className="text-[18px]">{title}</h3>
      {description && <p className="max-w-[36ch] text-sm text-ink-600">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again. If it keeps happening, contact support.',
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-10 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-coral-700 bg-coral-300">
        <AlertTriangle size={28} className="text-coral-700" aria-hidden="true" />
      </div>
      <h3 className="text-[18px]">{title}</h3>
      <p className="max-w-[38ch] text-sm text-ink-600">{description}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  className,
}: {
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  className?: string
}) {
  const content = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block font-sans text-[17px] leading-tight text-ink-900">{title}</span>
        {subtitle && <span className="mt-0.5 block text-[13px] font-bold text-ink-600">{subtitle}</span>}
      </span>
      {trailing}
    </>
  )
  const base = cn(
    'flex w-full items-center gap-3 rounded-jf-md border-2 border-line bg-paper-50 p-3 text-left shadow-lip',
    className,
  )
  if (onClick) {
    return (
      <button type="button" className={cn(base, 'cursor-pointer')} onClick={onClick}>
        {content}
      </button>
    )
  }
  return <div className={base}>{content}</div>
}

export function SectionHeader({
  title,
  caption,
  action,
}: {
  title: ReactNode
  caption?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[22px]">{title}</h2>
        {caption && <p className="text-sm text-ink-600">{caption}</p>}
      </div>
      {action}
    </div>
  )
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label?: string
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="chip"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export const Tabs = TabsPrimitive.Root

export function TabsList({ children }: { children: ReactNode }) {
  return <TabsPrimitive.List className="pk-tab-list">{children}</TabsPrimitive.List>
}

export function TabsTrigger({ value, children }: { value: string; children: ReactNode }) {
  return (
    <TabsPrimitive.Trigger value={value} className="pk-tab">
      {children}
    </TabsPrimitive.Trigger>
  )
}

export function TabsContent({ value, children }: { value: string; children: ReactNode }) {
  return (
    <TabsPrimitive.Content value={value} className="mt-3">
      {children}
    </TabsPrimitive.Content>
  )
}

export const DropdownMenu = DropdownMenuPrimitive.Root
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger

export function DropdownMenuContent({
  children,
  align = 'end',
}: {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
}) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content className="pk-menu max-h-[320px] overflow-y-auto" align={align} sideOffset={6}>
        {children}
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  )
}

export function DropdownMenuItem({
  icon,
  children,
  destructive = false,
  onSelect,
}: {
  icon?: ReactNode
  children: ReactNode
  destructive?: boolean
  onSelect?: () => void
}) {
  return (
    <DropdownMenuPrimitive.Item
      className={cn('pk-menu-item', destructive && 'text-coral-700')}
      onSelect={onSelect}
    >
      {icon}
      {children}
    </DropdownMenuPrimitive.Item>
  )
}

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger

export function DialogContent({
  title,
  description,
  children,
  footer,
}: {
  title?: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="pk-overlay" />
      <DialogPrimitive.Content className="pk-dialog">
        {title && <DialogPrimitive.Title className="text-[22px]">{title}</DialogPrimitive.Title>}
        {description && (
          <DialogPrimitive.Description className="mt-1 text-sm text-ink-600">
            {description}
          </DialogPrimitive.Description>
        )}
        {children && <div className="mt-4">{children}</div>}
        {footer && <div className="mt-5">{footer}</div>}
        <DialogPrimitive.Close className="pk-dialog-close" aria-label="Close">
          <X size={18} aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmLoading = false,
  destructive = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  confirmLoading?: boolean
  destructive?: boolean
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={title}
        description={description}
        footer={
          <div className="pair">
            <Button variant="neutral" disabled={confirmLoading} onClick={() => onOpenChange(false)}>
              {cancelLabel}
            </Button>
            <Button
              variant={destructive ? 'secondary' : 'primary'}
              loading={confirmLoading}
              onClick={() => {
                onConfirm()
                onOpenChange(false)
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        }
      />
    </Dialog>
  )
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  children?: ReactNode
  footer?: ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="pk-overlay" />
        <DialogPrimitive.Content className="pk-sheet">
          <div className="pk-sheet-grabber" aria-hidden="true" />
          {title && <DialogPrimitive.Title className="text-[20px]">{title}</DialogPrimitive.Title>}
          {children && <div className="mt-3">{children}</div>}
          {footer && <div className="mt-4">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export function PageHeader({
  title,
  subtitle,
  backLabel = 'Back',
  onBack,
  action,
}: {
  title: ReactNode
  subtitle?: ReactNode
  backLabel?: string
  onBack?: () => void
  action?: ReactNode
}) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div>
        {onBack && <BackLink label={backLabel} onClick={onBack} />}
        <h1 className="mt-1 text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-600">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}



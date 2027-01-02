
import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Loader2, RefreshCw, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as flags from 'country-flag-icons/react/3x2'
import PhoneInput from 'react-phone-number-input'
import 'react-phone-number-input/style.css'

import { paths } from '@/app/router/paths'
import { Input, Select } from '@/components/forms/controls'
import { FormField } from '@/components/forms/FormField'
import { GlassCard } from '@/components/shared/GlassCard'
import { useZones } from '@/features/registration/useZones'

import {
  confirmDelegate,
  findDelegate,
  type DelegateCredentials,
  type OfflineDelegate,
} from './api'

const buttonClass =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

const cardClass = 'dark:border-white/10 dark:bg-[#11141c] dark:shadow-black/40'
const fieldClass = 'dark:border-white/25 dark:bg-white/[0.045] dark:text-white'
const selectClass = 'dark:border-white/25 dark:bg-[#191c25] dark:text-white'

const emptyForm = {
  firstName: '',
  surname: '',
  phone: '',
  zoneId: '',
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

function DelegateResult({
  delegate,
  credentials,
  onConfirmed,
}: {
  delegate: OfflineDelegate
  credentials: DelegateCredentials
  onConfirmed: () => void
}) {
  const confirm = useMutation({
    mutationFn: () => confirmDelegate(credentials, delegate.id),
    onSuccess: onConfirmed,
  })

  const confirmedAt =
    confirm.data?.confirmedAt ?? delegate.confirmed_at

  const alreadyConfirmed =
    confirm.data?.alreadyConfirmed ?? delegate.already_confirmed

  return (
    <li>
      <GlassCard className={`grid gap-4 text-center ${cardClass}`}>
        <div>
          <p className="text-2xl font-bold">
            {delegate.title} {delegate.first_name} {delegate.surname}
          </p>

          <p className="text-sm text-muted-foreground">
            {[delegate.zone_name, delegate.designation]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>

        {!delegate.paid ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
          >
            Sorry, you haven’t yet been paid for. Kindly contact your
            Zonal Manager! Thank you!
          </p>
        ) : confirmedAt ? (
          <div
            role="status"
            className="grid justify-items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-4"
          >
            <CheckCircle2
              aria-hidden
              className="size-9 text-emerald-600 dark:text-emerald-400"
            />

            <p className="font-semibold text-emerald-700 dark:text-emerald-400">
              Attendance confirmed
            </p>

            <p className="text-sm text-muted-foreground">
              {alreadyConfirmed
                ? 'Your attendance had already been confirmed.'
                : 'Your attendance has been successfully confirmed.'}
            </p>

            <p className="text-xs text-muted-foreground">
              Confirmed on {formatTime(confirmedAt)}
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              className={buttonClass}
              disabled={confirm.isPending}
              onClick={() => confirm.mutate()}
            >
              {confirm.isPending ? (
                <Loader2
                  aria-hidden
                  className="size-5 animate-spin"
                />
              ) : (
                <CheckCircle2 aria-hidden className="size-5" />
              )}

              {confirm.isPending
                ? 'Confirming…'
                : 'Confirm attendance'}
            </button>

            {confirm.error && (
              <p role="alert" className="text-sm text-destructive">
                {confirm.error.message}
              </p>
            )}
          </>
        )}
      </GlassCard>
    </li>
  )
}

export function OfflineConfirmation() {
  const zones = useZones()

  const [form, setForm] = useState(emptyForm)
  const [hint, setHint] = useState('')
  const [credentials, setCredentials] =
    useState<DelegateCredentials | null>(null)

  const resultsQuery = useQuery({
    queryKey: ['offline-delegates', credentials],
    queryFn: () => findDelegate(credentials!),
    enabled: credentials !== null,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  })

  const results = resultsQuery.data?.results
  const searching = resultsQuery.isFetching && !resultsQuery.data

  const update = (change: Partial<typeof emptyForm>) => {
    setForm((current) => ({
      ...current,
      ...change,
    }))

    setHint('')
    setCredentials(null)
  }

  const submit = () => {
    const firstName = form.firstName.trim()
    const surname = form.surname.trim()

    if (!firstName || !surname) {
      setHint('Enter both your first name and surname.')
      return
    }

    if (form.phone.replace(/\D/g, '').length < 7) {
      setHint('Enter your full phone number.')
      return
    }

    if (!form.zoneId) {
      setHint('Select your zone.')
      return
    }

    setHint('')

    setCredentials({
      fullName: `${firstName} ${surname}`,
      phone: form.phone,
      zoneId: form.zoneId,
    })
  }

  return (
    <div className="mx-auto grid w-full max-w-md gap-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold sm:text-3xl">
          Offline Attendance Confirmation
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Enter the details you registered with.
        </p>
      </div>

      <GlassCard className={cardClass}>
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <FormField id="firstName" label="First name">
            {(field) => (
              <Input
                {...field}
                className={fieldClass}
                required
                maxLength={60}
                autoComplete="off"
                placeholder="Enter your first name"
                value={form.firstName}
                onChange={(e) =>
                  update({ firstName: e.target.value })
                }
              />
            )}
          </FormField>

          <FormField id="surname" label="Surname">
            {(field) => (
              <Input
                {...field}
                className={fieldClass}
                required
                maxLength={60}
                autoComplete="off"
                placeholder="Enter your surname"
                value={form.surname}
                onChange={(e) =>
                  update({ surname: e.target.value })
                }
              />
            )}
          </FormField>

          <FormField id="phone" label="Phone number">
            {(field) => (
              <PhoneInput
                international
                defaultCountry="NG"
                flags={flags}
                id={field.id}
                value={form.phone || undefined}
                onChange={(value) =>
                  update({ phone: value ?? '' })
                }
                autoComplete="off"
                placeholder="Enter your phone number"
                className="registration-phone"
                numberInputProps={{
                  className:
                    'h-12 w-full rounded-xl border border-foreground/25 bg-background px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 ' +
                    fieldClass,
                }}
              />
            )}
          </FormField>

          <FormField
            id="zone"
            label="Zone"
            error={
              zones.isError
                ? 'We could not load the zones. Refresh the page.'
                : undefined
            }
          >
            {(field) => (
              <Select
                {...field}
                className={selectClass}
                required
                value={form.zoneId}
                disabled={zones.isPending || zones.isError}
                onChange={(e) =>
                  update({ zoneId: e.target.value })
                }
              >
                <option value="">
                  {zones.isPending
                    ? 'Loading zones…'
                    : 'Select your zone'}
                </option>

                {zones.data?.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          {(hint || resultsQuery.error) && (
            <p
              role="alert"
              className="text-sm font-medium text-destructive"
            >
              {hint || resultsQuery.error?.message}
            </p>
          )}

          <button
            type="submit"
            className={buttonClass}
            disabled={searching || zones.isPending || zones.isError}
          >
            {searching ? (
              <Loader2
                size={16}
                className="animate-spin"
                aria-hidden
              />
            ) : (
              <Search size={16} aria-hidden />
            )}

            Search Delegate
          </button>
        </form>
      </GlassCard>

      {results?.length === 0 && (
        <p
          role="status"
          className="text-center text-sm text-muted-foreground"
        >
          We couldn’t find you. Check your name, phone number and
          zone, or{' '}
          <Link
            to={paths.public.registerOffline}
            className="font-semibold text-primary underline dark:text-white"
          >
            register here
          </Link>.
        </p>
      )}

      {credentials && results && results.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>

              Live status
            </p>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline underline-offset-4 dark:text-white"
              onClick={() => void resultsQuery.refetch()}
            >
              <RefreshCw size={12} aria-hidden />
              Refresh
            </button>
          </div>

          <ul className="grid gap-3">
            {results.map((delegate) => (
              <DelegateResult
                key={delegate.id}
                delegate={delegate}
                credentials={credentials}
                onConfirmed={() => void resultsQuery.refetch()}
              />
            ))}
          </ul>

          <button
            type="button"
            onClick={() => update(emptyForm)}
            className="text-sm font-semibold text-primary underline underline-offset-4 dark:text-white"
          >
            Check another delegate
          </button>
        </>
      )}
    </div>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { FormField } from '@/components/forms/FormField'
import { Input, Select } from '@/components/forms/controls'
import { GlassCard } from '@/components/shared/GlassCard'
import { useZones } from '@/features/registration/useZones'
import { provisionErrorMessage, provisionStaff } from './api'

const schema = z
  .object({
    fullName: z.string().trim().min(1, 'Full name is required').max(100, 'Full name is too long'),
    email: z.string().trim().min(1, 'Email address is required').pipe(z.email('Enter a valid email address')),
    role: z.enum(['zone_staff', 'hq_admin']),
    zoneId: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.role === 'zone_staff' && !/^\d+$/.test(values.zoneId)) {
      ctx.addIssue({ code: 'custom', path: ['zoneId'], message: 'Select the staff member’s zone' })
    }
  })
type Values = z.input<typeof schema>

export function ProvisionStaffForm() {
  const zones = useZones()
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { fullName: '', email: '', role: 'zone_staff', zoneId: '' } })

  const invite = useMutation({
    mutationFn: (values: Values) =>
      provisionStaff({
        email: values.email.trim(),
        fullName: values.fullName.trim(),
        role: values.role,
        ...(values.role === 'zone_staff' ? { zoneId: Number(values.zoneId) } : {}),
      }),
    onSuccess: async () => {
      reset()
      await queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })

  const isZoneStaff = useWatch({ control, name: 'role' }) === 'zone_staff'

  return (
    <GlassCard className="max-w-2xl">
      <h2 className="text-xl font-bold">Invite a staff member</h2>
      <p className="mt-1 text-sm text-muted-foreground">They receive an email invitation to set their own password. Each person gets their own account.</p>
      <form noValidate onSubmit={handleSubmit((values) => invite.mutate(values))} className="mt-6 grid gap-5 sm:grid-cols-2">
        <FormField id="staff-fullName" label="Full name" error={errors.fullName?.message}>
          {(control) => <Input {...control} autoComplete="off" {...register('fullName')} />}
        </FormField>
        <FormField id="staff-email" label="Email address" error={errors.email?.message}>
          {(control) => <Input {...control} type="email" autoComplete="off" {...register('email')} />}
        </FormField>
        <FormField id="staff-role" label="Role" error={errors.role?.message}>
          {(control) => (
            <Select {...control} {...register('role')}>
              <option value="zone_staff">Zone staff</option>
              <option value="hq_admin">HQ administrator</option>
            </Select>
          )}
        </FormField>
        {isZoneStaff ? (
          <FormField id="staff-zone" label="Zone" error={errors.zoneId?.message}>
            {(control) => (
              <Select {...control} disabled={zones.isPending || zones.isError} {...register('zoneId')}>
                <option value="">{zones.isPending ? 'Loading zones…' : 'Select a zone'}</option>
                {zones.data?.map((zone) => (
                  <option key={zone.id} value={String(zone.id)}>
                    {zone.name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        ) : null}
        <div className="sm:col-span-2">
          {invite.isError ? (
            <p role="alert" className="mb-4 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
              {provisionErrorMessage(invite.error)}
            </p>
          ) : null}
          {invite.isSuccess ? (
            <p role="status" className="mb-4 text-sm font-medium text-primary">
              Invitation sent.
            </p>
          ) : null}
          <button
            type="submit"
            disabled={invite.isPending}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            {invite.isPending ? 'Sending…' : 'Send invitation'}
          </button>
        </div>
      </form>
    </GlassCard>
  )
}

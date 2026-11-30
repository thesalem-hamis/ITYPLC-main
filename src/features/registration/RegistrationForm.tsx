// import { zodResolver } from '@hookform/resolvers/zod'
// import { useMutation } from '@tanstack/react-query'
// import { CheckCircle2 } from 'lucide-react'
// import { useEffect, useRef } from 'react'
// import { useForm } from 'react-hook-form'
// import { paths } from '@/app/router/paths'
// import { FormField } from '@/components/forms/FormField'
// import { Input, Select } from '@/components/forms/controls'
// import { ButtonLink } from '@/components/shared/ButtonLink'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { consentStatement } from '@/lib/site-content'
// import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
// import { submitErrorMessage, submitRegistration } from './api'
// import { registrationSchema, type RegistrationFormValues } from './schema'
// import { useZones } from './useZones'

// const emptyValues: RegistrationFormValues = {
//   firstName: '',
//   surname: '',
//   email: '',
//   phone: '',
//   kingschatUsername: '',
//   country: '',
//   zoneId: '',
//   churchBranch: '',
//   designation: '',
//   title: '',
//   ageRange: '',
//   workshopInterests: '',
//   guardianEmail: '',
//   guardianPhone: '',
//   consent: false,
//   website: '',
// }

// function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
//   return (
//     <fieldset className="grid gap-5 sm:grid-cols-2">
//       <legend className="mb-1 font-display text-xl font-bold">{legend}</legend>
//       {children}
//     </fieldset>
//   )
// }

// export function RegistrationForm() {
//   const zones = useZones()
//   const successRef = useRef<HTMLHeadingElement>(null)
//   const {
//     register,
//     handleSubmit,
//     reset,
//     formState: { errors },
//   } = useForm<RegistrationFormValues>({
//     resolver: zodResolver(registrationSchema),
//     defaultValues: emptyValues,
//     mode: 'onTouched',
//   })

//   const mutation = useMutation({
//     mutationFn: async (values: RegistrationFormValues) => {
//       // Honeypot filled: behave as if it worked, but save nothing.
//       if (values.website) return
//       await submitRegistration(values)
//     },
//     onSuccess: () => reset(emptyValues),
//   })

//   useEffect(() => {
//     if (mutation.isSuccess) successRef.current?.focus()
//   }, [mutation.isSuccess])

//   if (mutation.isSuccess) {
//     return (
//       <GlassCard className="max-w-2xl p-8">
//         <CheckCircle2 aria-hidden className="size-10 text-primary" />
//         <h2 ref={successRef} tabIndex={-1} className="mt-4 text-2xl font-bold focus:outline-none">
//           You are registered for ITPLC 2027
//         </h2>
//         <p className="mt-3 text-muted-foreground">
//           Your registration has been received. Payment is made outside this website: pay through your zone, and zone staff will confirm it.
//         </p>
//         <div className="mt-6 flex flex-wrap gap-3">
//           <ButtonLink to={paths.public.home}>Back to home</ButtonLink>
//           <button
//             type="button"
//             className="rounded-full border border-white/70 bg-white/50 px-6 py-3 text-sm font-semibold backdrop-blur-md hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
//             onClick={() => mutation.reset()}
//           >
//             Register another person
//           </button>
//         </div>
//       </GlassCard>
//     )
//   }

//   const submitting = mutation.isPending

//   return (
//     <GlassCard className="max-w-3xl p-6 sm:p-8">
//       <form noValidate onSubmit={handleSubmit((values) => mutation.mutate(values))} className="grid gap-10">
//         <p className="text-sm text-muted-foreground">All fields are required.</p>

//         <Fieldset legend="About you">
//           <FormField id="firstName" label="Name" error={errors.firstName?.message}>
//             {(control) => <Input {...control} autoComplete="given-name" {...register('firstName')} />}
//           </FormField>
//           <FormField id="surname" label="Surname" error={errors.surname?.message}>
//             {(control) => <Input {...control} autoComplete="family-name" {...register('surname')} />}
//           </FormField>
//           <FormField id="title" label="Title" error={errors.title?.message}>
//             {(control) => (
//               <Select {...control} {...register('title')}>
//                 <option value="">Select title</option>
//                 {TITLES.map((title) => (
//                   <option key={title} value={title}>
//                     {title}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>
//           <FormField id="designation" label="Designation" error={errors.designation?.message}>
//             {(control) => (
//               <Select {...control} {...register('designation')}>
//                 <option value="">Select designation</option>
//                 {DESIGNATIONS.map((designation) => (
//                   <option key={designation} value={designation}>
//                     {designation}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>
//           <FormField id="ageRange" label="Age range" error={errors.ageRange?.message}>
//             {(control) => (
//               <Select {...control} {...register('ageRange')}>
//                 <option value="">Select age range</option>
//                 {AGE_RANGES.map((range) => (
//                   <option key={range} value={range}>
//                     {range}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>
//           <FormField id="email" label="Email address" error={errors.email?.message}>
//             {(control) => <Input {...control} type="email" autoComplete="email" {...register('email')} />}
//           </FormField>
//           <FormField id="phone" label="Phone number" error={errors.phone?.message} hint="Include the country code, for example +234.">
//             {(control) => <Input {...control} type="tel" autoComplete="tel" {...register('phone')} />}
//           </FormField>
//           <FormField
//             id="kingschatUsername"
//             label="KingsChat Username"
//             error={errors.kingschatUsername?.message}
//             hint="With or without the @."
//           >
//             {(control) => <Input {...control} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...register('kingschatUsername')} />}
//           </FormField>
//         </Fieldset>

//         <Fieldset legend="Your zone and church">
//           <FormField id="country" label="Country" error={errors.country?.message}>
//             {(control) => <Input {...control} autoComplete="country-name" {...register('country')} />}
//           </FormField>
//           <FormField
//             id="zoneId"
//             label="Zone"
//             error={errors.zoneId?.message ?? (zones.isError ? 'We could not load the zones.' : undefined)}
//           >
//             {(control) => (
//               <Select {...control} disabled={zones.isPending || zones.isError} {...register('zoneId')}>
//                 <option value="">{zones.isPending ? 'Loading zones…' : 'Select your zone'}</option>
//                 {zones.data?.map((zone) => (
//                   <option key={zone.id} value={String(zone.id)}>
//                     {zone.name}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>
//           {zones.isError ? (
//             <div className="sm:col-span-2">
//               <button
//                 type="button"
//                 className="text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
//                 onClick={() => void zones.refetch()}
//               >
//                 Try loading zones again
//               </button>
//             </div>
//           ) : null}
//           <FormField id="churchBranch" label="Church or branch" error={errors.churchBranch?.message}>
//             {(control) => <Input {...control} {...register('churchBranch')} />}
//           </FormField>
//           <FormField
//             id="workshopInterests"
//             label="Workshop interests"
//             error={errors.workshopInterests?.message}
//             hint="Separate several interests with commas."
//           >
//             {(control) => <Input {...control} {...register('workshopInterests')} />}
//           </FormField>
//         </Fieldset>

//         <Fieldset legend="Parent or guardian">
//           <FormField id="guardianEmail" label="Parent or guardian email" error={errors.guardianEmail?.message}>
//             {(control) => <Input {...control} type="email" {...register('guardianEmail')} />}
//           </FormField>
//           <FormField id="guardianPhone" label="Parent or guardian phone number" error={errors.guardianPhone?.message} hint="Include the country code.">
//             {(control) => <Input {...control} type="tel" {...register('guardianPhone')} />}
//           </FormField>
//         </Fieldset>

//         <div>
//           <div className="flex items-start gap-3">
//             <input
//               id="consent"
//               type="checkbox"
//               className="mt-1 size-5 shrink-0 rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
//               aria-invalid={Boolean(errors.consent)}
//               aria-describedby={errors.consent ? 'consent-error' : undefined}
//               {...register('consent')}
//             />
//             <label htmlFor="consent" className="text-sm">
//               {consentStatement}
//             </label>
//           </div>
//           {errors.consent ? (
//             <p id="consent-error" className="mt-1.5 text-sm font-medium text-destructive">
//               {errors.consent.message}
//             </p>
//           ) : null}
//         </div>

//         {/* Honeypot: hidden from people and assistive technology. */}
//         <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
//           <label htmlFor="website">Leave this field empty</label>
//           <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
//         </div>

//         {mutation.isError ? (
//           <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//             {submitErrorMessage(mutation.error)}
//           </p>
//         ) : null}

//         <div>
//           <button
//             type="submit"
//             disabled={submitting}
//             className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
//           >
//             {submitting ? 'Submitting…' : 'Register'}
//           </button>
//         </div>
//       </form>
//     </GlassCard>
//   )
// }


// import { zodResolver } from '@hookform/resolvers/zod'
// import { useMutation } from '@tanstack/react-query'
// import { ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react'
// import { useEffect, useRef } from 'react'
// import { Controller, useForm } from 'react-hook-form'
// import PhoneInput from 'react-phone-number-input'
// import 'react-phone-number-input/style.css'

// import { paths } from '@/app/router/paths'
// import { FormField } from '@/components/forms/FormField'
// import { Input, Select } from '@/components/forms/controls'
// import { ButtonLink } from '@/components/shared/ButtonLink'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { consentStatement } from '@/lib/site-content'
// import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'

// import { submitErrorMessage, submitRegistration } from './api'
// import { registrationSchema, type RegistrationFormValues } from './schema'
// import { useZones } from './useZones'

// const emptyValues: RegistrationFormValues = {
//   firstName: '',
//   surname: '',
//   email: '',
//   phone: '',
//   kingschatUsername: '',
//   country: '',
//   zoneId: '',
//   designation: '',
//   title: '',
//   ageRange: '',
//   guardianEmail: '',
//   guardianPhone: '',
//   consent: false,
//   website: '',
// }

// const inputClassName =
//   'h-13 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground/65 hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/15 dark:bg-white/[0.045] dark:text-white dark:placeholder:text-white/40 dark:hover:border-primary/60 dark:focus:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-60'

// const selectClassName =
//   'h-13 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground shadow-sm outline-none transition-all hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/15 dark:bg-[#191c25] dark:text-white dark:hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-60'

// const invalidClassName =
//   '!border-destructive focus:!border-destructive focus:!ring-destructive/10'

// function requiresGuardianDetails(ageRange: string) {
//   const normalized = ageRange.replace(/[–—]/g, '-')
//   return /13\s*-\s*18/.test(normalized)
// }

// export function RegistrationForm() {
//   const zones = useZones()
//   const successRef = useRef<HTMLHeadingElement>(null)

//   const {
//     control,
//     register,
//     handleSubmit,
//     reset,
//     watch,
//     setValue,
//     formState: { errors },
//   } = useForm<RegistrationFormValues>({
//     resolver: zodResolver(registrationSchema),
//     defaultValues: emptyValues,
//     mode: 'onTouched',
//   })

//   const selectedAgeRange = watch('ageRange')
//   const showGuardianFields = requiresGuardianDetails(selectedAgeRange)

//   const mutation = useMutation({
//     mutationFn: async (values: RegistrationFormValues) => {
//       // Honeypot filled: behave as if it worked, but save nothing.
//       if (values.website) return
//       await submitRegistration(values)
//     },
//     onSuccess: () => reset(emptyValues),
//   })

//   useEffect(() => {
//     if (!showGuardianFields) {
//       setValue('guardianEmail', '', { shouldValidate: false })
//       setValue('guardianPhone', '', { shouldValidate: false })
//       setValue('consent', false, { shouldValidate: false })
//     }
//   }, [showGuardianFields, setValue])

//   useEffect(() => {
//     if (mutation.isSuccess) {
//       successRef.current?.focus()
//     }
//   }, [mutation.isSuccess])

//   if (mutation.isSuccess) {
//     return (
//       <GlassCard className="mx-auto w-full max-w-2xl rounded-3xl border border-border/60 bg-card p-7 shadow-xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-[#11141c] sm:p-10">
//         <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
//           <CheckCircle2 aria-hidden className="size-9" />
//         </div>

//         <h2
//           ref={successRef}
//           tabIndex={-1}
//           className="mt-6 text-center text-2xl font-bold tracking-tight focus:outline-none sm:text-3xl"
//         >
//           You are registered for ITPLC 2027
//         </h2>

//         <p className="mx-auto mt-3 max-w-lg text-center leading-7 text-muted-foreground">
//           Your registration has been received. Payment is made outside this
//           website: pay through your zone, and zone staff will confirm it.
//         </p>

//         <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
//           <ButtonLink to={paths.public.home}>Back to home</ButtonLink>

//           <button
//             type="button"
//             className="inline-flex items-center justify-center rounded-full border border-border bg-background px-6 py-3 text-sm font-semibold transition-colors hover:bg-muted dark:border-white/15 dark:bg-white/[0.05] dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
//             onClick={() => mutation.reset()}
//           >
//             Register another person
//           </button>
//         </div>
//       </GlassCard>
//     )
//   }

//   const submitting = mutation.isPending

//   return (
//     <GlassCard className="mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-border/70 bg-card p-0 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-[#11141c] dark:shadow-black/40">
//       <form
//         noValidate
//         onSubmit={handleSubmit((values) => mutation.mutate(values))}
//         className="grid gap-8 p-5 sm:gap-9 sm:p-8 lg:p-10"
//       >
//         {/* Form introduction */}
//         <div className="flex flex-col gap-2 border-b border-border/70 pb-6 dark:border-white/10">
//           <div className="flex items-center gap-2">
//             <span className="size-2 rounded-full bg-primary" />
//             <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
//               ITPLC 2027 Registration
//             </p>
//           </div>

//           <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
//             Registration details
//           </h2>

//           <p className="text-sm leading-6 text-muted-foreground">
//             Fill in your details below to complete your conference registration.
//             Please ensure your information is accurate.
//           </p>
//         </div>

//         {/* Personal details */}
//         <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
//           <FormField
//             id="firstName"
//             label="First name"
//             error={errors.firstName?.message}
//           >
//             {(field) => (
//               <Input
//                 {...field}
//                 {...register('firstName')}
//                 className={`${inputClassName} ${errors.firstName ? invalidClassName : ''}`}
//                 placeholder="Enter your first name"
//                 autoComplete="given-name"
//               />
//             )}
//           </FormField>

//           <FormField
//             id="surname"
//             label="Surname"
//             error={errors.surname?.message}
//           >
//             {(field) => (
//               <Input
//                 {...field}
//                 {...register('surname')}
//                 className={`${inputClassName} ${errors.surname ? invalidClassName : ''}`}
//                 placeholder="Enter your surname"
//                 autoComplete="family-name"
//               />
//             )}
//           </FormField>

//           <FormField id="title" label="Title" error={errors.title?.message}>
//             {(field) => (
//               <Select
//                 {...field}
//                 {...register('title')}
//                 className={`${selectClassName} ${errors.title ? invalidClassName : ''}`}
//               >
//                 <option value="">Select your title</option>
//                 {TITLES.map((title) => (
//                   <option key={title} value={title}>
//                     {title}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>

//           <FormField
//             id="designation"
//             label="Designation"
//             error={errors.designation?.message}
//           >
//             {(field) => (
//               <Select
//                 {...field}
//                 {...register('designation')}
//                 className={`${selectClassName} ${errors.designation ? invalidClassName : ''}`}
//               >
//                 <option value="">Select your designation</option>
//                 {DESIGNATIONS.map((designation) => (
//                   <option key={designation} value={designation}>
//                     {designation}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>

//           <FormField
//             id="ageRange"
//             label="Age range"
//             error={errors.ageRange?.message}
//           >
//             {(field) => (
//               <Select
//                 {...field}
//                 {...register('ageRange')}
//                 className={`${selectClassName} ${errors.ageRange ? invalidClassName : ''}`}
//               >
//                 <option value="">Select your age range</option>
//                 {AGE_RANGES.map((range) => (
//                   <option key={range} value={range}>
//                     {range}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>

//           <FormField
//             id="email"
//             label="Email address"
//             error={errors.email?.message}
//           >
//             {(field) => (
//               <Input
//                 {...field}
//                 {...register('email')}
//                 className={`${inputClassName} ${errors.email ? invalidClassName : ''}`}
//                 type="email"
//                 placeholder="you@example.com"
//                 autoComplete="email"
//               />
//             )}
//           </FormField>

//           <FormField
//             id="phone"
//             label="Phone number"
//             error={errors.phone?.message}
//             hint="Select your country code and enter your number."
//           >
//             {() => (
//               <Controller
//                 name="phone"
//                 control={control}
//                 render={({ field }) => (
//                   <PhoneInput
//                     international
//                     defaultCountry="NG"
//                     value={field.value || undefined}
//                     onChange={(value) => field.onChange(value ?? '')}
//                     onBlur={field.onBlur}
//                     name={field.name}
//                     placeholder="Enter your phone number"
//                     className={`registration-phone ${errors.phone ? 'has-error' : ''}`}
//                     numberInputProps={{
//                       className: `${inputClassName} ${errors.phone ? invalidClassName : ''}`,
//                     }}
//                   />
//                 )}
//               />
//             )}
//           </FormField>

//           <FormField
//             id="kingschatUsername"
//             label="KingsChat username"
//             error={errors.kingschatUsername?.message}
//             // hint="You can enter it with or without the @ symbol."
//           >
//             {(field) => (
//               <Input
//                 {...field}
//                 {...register('kingschatUsername')}
//                 className={`${inputClassName} ${errors.kingschatUsername ? invalidClassName : ''}`}
//                 placeholder="Enter your KingsChat username"
//                 autoCapitalize="none"
//                 autoCorrect="off"
//                 spellCheck={false}
//               />
//             )}
//           </FormField>
//         </div>

//         {/* Conference location */}
//         <div className="grid gap-x-5 gap-y-6 border-t border-border/70 pt-8 dark:border-white/10 sm:grid-cols-2">
//           <FormField
//             id="country"
//             label="Country"
//             error={errors.country?.message}
//           >
//             {(field) => (
//               <Input
//                 {...field}
//                 {...register('country')}
//                 className={`${inputClassName} ${errors.country ? invalidClassName : ''}`}
//                 placeholder="Enter your country"
//                 autoComplete="country-name"
//               />
//             )}
//           </FormField>

//           <FormField
//             id="zoneId"
//             label="Zone"
//             error={
//               errors.zoneId?.message ??
//               (zones.isError ? 'We could not load the zones.' : undefined)
//             }
//           >
//             {(field) => (
//               <Select
//                 {...field}
//                 {...register('zoneId')}
//                 className={`${selectClassName} ${errors.zoneId ? invalidClassName : ''}`}
//                 disabled={zones.isPending || zones.isError}
//               >
//                 <option value="">
//                   {zones.isPending ? 'Loading zones…' : 'Select your zone'}
//                 </option>

//                 {zones.data?.map((zone) => (
//                   <option key={zone.id} value={String(zone.id)}>
//                     {zone.name}
//                   </option>
//                 ))}
//               </Select>
//             )}
//           </FormField>

//           {zones.isError && (
//             <div className="sm:col-span-2">
//               <button
//                 type="button"
//                 className="text-sm font-semibold text-primary underline underline-offset-4"
//                 onClick={() => void zones.refetch()}
//               >
//                 Try loading zones again
//               </button>
//             </div>
//           )}
//         </div>

//         {/* Parent or guardian: only for ages 13–18 */}
//         {showGuardianFields && (
//           <fieldset className="grid gap-x-5 gap-y-6 rounded-2xl border border-primary/20 bg-primary/[0.035] p-5 dark:border-primary/30 dark:bg-primary/10 sm:grid-cols-2 sm:p-6">
//             <legend className="px-2 text-base font-bold">
//               Parent or guardian
//             </legend>

//             <p className="text-sm leading-6 text-muted-foreground sm:col-span-2">
//               Please provide the contact details of your parent or guardian.
//             </p>

//             <FormField
//               id="guardianEmail"
//               label="Parent or guardian email"
//               error={errors.guardianEmail?.message}
//             >
//               {(field) => (
//                 <Input
//                   {...field}
//                   {...register('guardianEmail')}
//                   className={`${inputClassName} ${errors.guardianEmail ? invalidClassName : ''}`}
//                   type="email"
//                   placeholder="Enter guardian's email"
//                 />
//               )}
//             </FormField>

//             <FormField
//               id="guardianPhone"
//               label="Parent or guardian phone"
//               error={errors.guardianPhone?.message}
//             >
//               {() => (
//                 <Controller
//                   name="guardianPhone"
//                   control={control}
//                   render={({ field }) => (
//                     <PhoneInput
//                       international
//                       defaultCountry="NG"
//                       value={field.value || undefined}
//                       onChange={(value) => field.onChange(value ?? '')}
//                       onBlur={field.onBlur}
//                       name={field.name}
//                       placeholder="Enter guardian's phone number"
//                       className={`registration-phone ${errors.guardianPhone ? 'has-error' : ''}`}
//                       numberInputProps={{
//                         className: `${inputClassName} ${errors.guardianPhone ? invalidClassName : ''}`,
//                       }}
//                     />
//                   )}
//                 />
//               )}
//             </FormField>
//           </fieldset>
//         )}

//         {/* Consent only for ages 13–18 */}
//         {showGuardianFields && (
//           <div className="rounded-2xl border border-border/70 bg-muted/30 p-5 dark:border-white/10 dark:bg-white/[0.04]">
//             <div className="flex items-start gap-3">
//               <input
//                 id="consent"
//                 type="checkbox"
//                 className="mt-1 size-5 shrink-0 cursor-pointer rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
//                 aria-invalid={Boolean(errors.consent)}
//                 aria-describedby={
//                   errors.consent ? 'consent-error' : undefined
//                 }
//                 {...register('consent')}
//               />

//               <label
//                 htmlFor="consent"
//                 className="cursor-pointer text-sm leading-6 text-muted-foreground"
//               >
//                 {consentStatement}
//               </label>
//             </div>

//             {errors.consent && (
//               <p
//                 id="consent-error"
//                 className="mt-2 text-sm font-medium text-destructive"
//               >
//                 {errors.consent.message}
//               </p>
//             )}
//           </div>
//         )}

//         {/* Honeypot */}
//         <div
//           aria-hidden
//           className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
//         >
//           <label htmlFor="website">Leave this field empty</label>
//           <input
//             id="website"
//             type="text"
//             tabIndex={-1}
//             autoComplete="off"
//             {...register('website')}
//           />
//         </div>

//         {mutation.isError && (
//           <p
//             role="alert"
//             className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
//           >
//             {submitErrorMessage(mutation.error)}
//           </p>
//         )}

//         {/* Submit */}
//         <div className="border-t border-border/70 pt-6 dark:border-white/10">
//           <button
//             type="submit"
//             disabled={submitting}
//             className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring enabled:hover:bg-foreground enabled:hover:text-background disabled:cursor-not-allowed disabled:opacity-60"
//           >
//             {submitting ? (
//               <>
//                 <Loader2 size={16} className="animate-spin" aria-hidden />
//                 Submitting…
//               </>
//             ) : (
//               <>
//                 Register
//                 <ArrowUpRight
//                   size={16}
//                   aria-hidden
//                   className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
//                 />
//               </>
//             )}
//           </button>

//           <p className="mt-3 text-center text-xs leading-5 text-muted-foreground">
//             Please review your details before submitting your registration.
//           </p>
//         </div>
//       </form>
//     </GlassCard>
//   )
// }

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import PhoneInput from 'react-phone-number-input'
import 'react-phone-number-input/style.css'

import { paths } from '@/app/router/paths'
import { FormField } from '@/components/forms/FormField'
import { Input, Select } from '@/components/forms/controls'
import { ButtonLink } from '@/components/shared/ButtonLink'
import { GlassCard } from '@/components/shared/GlassCard'
import { consentStatement } from '@/lib/site-content'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'

import { submitErrorMessage, submitRegistration } from './api'
import { setHandbookToken } from './handbookAccess'
import { registrationSchema, type RegistrationFormValues } from './schema'
import { useZones } from './useZones'

const emptyValues: RegistrationFormValues = {
  firstName: '',
  surname: '',
  email: '',
  phone: '',
  kingschatUsername: '',
  country: '',
  zoneId: '',
  designation: '',
  title: '',
  ageRange: '',
  guardianEmail: '',
  guardianPhone: '',
  consent: false,
  website: '',
}

const inputClassName =
  'h-13 w-full rounded-xl border border-foreground/25 bg-background px-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/65 hover:border-primary/60 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/25 dark:bg-white/[0.045] dark:text-white dark:placeholder:text-white/40 dark:hover:border-primary/60 dark:focus:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-60'

const selectClassName =
  'h-13 w-full rounded-xl border border-foreground/25 bg-background px-4 text-sm text-foreground outline-none transition-all hover:border-primary/60 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/25 dark:bg-[#191c25] dark:text-white dark:hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-60'

const invalidClassName =
  '!border-destructive focus:!border-destructive focus:!ring-destructive/10'

function requiresGuardianDetails(ageRange: string) {
  const normalized = ageRange.replace(/[–—]/g, '-')
  return /13\s*-\s*18/.test(normalized)
}

export function RegistrationForm() {
  const zones = useZones()
  const successRef = useRef<HTMLHeadingElement>(null)

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: emptyValues,
    mode: 'onTouched',
  })

  const selectedAgeRange = watch('ageRange')
  const showGuardianFields = requiresGuardianDetails(selectedAgeRange)

  const mutation = useMutation({
    mutationFn: async (values: RegistrationFormValues) => {
      // Honeypot filled: behave as if it worked, but save nothing.
      if (values.website) return
      const token = await submitRegistration(values)
      // Store the handbook access token so the delegate can download the
      // handbook immediately without registering again.
      if (token) setHandbookToken(token)
    },
    onSuccess: () => reset(emptyValues),
  })

  useEffect(() => {
    if (!showGuardianFields) {
      setValue('guardianEmail', '', { shouldValidate: false })
      setValue('guardianPhone', '', { shouldValidate: false })
      setValue('consent', false, { shouldValidate: false })
    }
  }, [showGuardianFields, setValue])

  useEffect(() => {
    if (mutation.isSuccess) {
      successRef.current?.focus()
    }
  }, [mutation.isSuccess])

  if (mutation.isSuccess) {
    return (
      <GlassCard className="mx-auto w-full max-w-2xl rounded-3xl border border-border/60 bg-card p-7 shadow-xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-[#11141c] sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 aria-hidden className="size-9" />
        </div>

        <h2
          ref={successRef}
          tabIndex={-1}
          className="mt-6 text-center text-2xl font-bold tracking-tight focus:outline-none sm:text-3xl"
        >
          You are registered for ITPLC 2027
        </h2>

        <p className="mx-auto mt-3 max-w-lg text-center leading-7 text-muted-foreground">
          Your registration has been received. Payment is made outside this
          website: pay through your zone, and zone staff will confirm it.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to={paths.public.home}>Back to home</ButtonLink>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-full border border-border bg-background px-6 py-3 text-sm font-semibold transition-colors hover:bg-muted dark:border-white/15 dark:bg-white/[0.05] dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onClick={() => mutation.reset()}
          >
            Register another person
          </button>
        </div>
      </GlassCard>
    )
  }

  const submitting = mutation.isPending

  return (
    <GlassCard className="mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-border/70 bg-card p-0 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-[#11141c] dark:shadow-black/40">
      <form
        noValidate
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        className="grid gap-8 p-5 sm:gap-9 sm:p-8 lg:p-10"
      >
        {/* Form introduction */}
        <div className="flex flex-col gap-2 border-b border-border/70 pb-6 dark:border-white/10">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              ITPLC 2027 Registration
            </p>
          </div>

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Registration details
          </h2>

          <p className="text-sm leading-6 text-muted-foreground">
            Fill in your details below to complete your conference registration.
            Please ensure your information is accurate.
          </p>
        </div>

        {/* Personal details */}
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
          <FormField
            id="firstName"
            label="First name"
            error={errors.firstName?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register('firstName')}
                className={`${inputClassName} ${errors.firstName ? invalidClassName : ''}`}
                placeholder="Enter your first name"
                autoComplete="given-name"
              />
            )}
          </FormField>

          <FormField
            id="surname"
            label="Surname"
            error={errors.surname?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register('surname')}
                className={`${inputClassName} ${errors.surname ? invalidClassName : ''}`}
                placeholder="Enter your surname"
                autoComplete="family-name"
              />
            )}
          </FormField>

          <FormField id="title" label="Title" error={errors.title?.message}>
            {(field) => (
              <Select
                {...field}
                {...register('title')}
                className={`${selectClassName} ${errors.title ? invalidClassName : ''}`}
              >
                <option value="">Select your title</option>
                {TITLES.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField
            id="designation"
            label="Designation"
            error={errors.designation?.message}
          >
            {(field) => (
              <Select
                {...field}
                {...register('designation')}
                className={`${selectClassName} ${errors.designation ? invalidClassName : ''}`}
              >
                <option value="">Select your designation</option>
                {DESIGNATIONS.map((designation) => (
                  <option key={designation} value={designation}>
                    {designation}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField
            id="ageRange"
            label="Age range"
            error={errors.ageRange?.message}
          >
            {(field) => (
              <Select
                {...field}
                {...register('ageRange')}
                className={`${selectClassName} ${errors.ageRange ? invalidClassName : ''}`}
              >
                <option value="">Select your age range</option>
                {AGE_RANGES.map((range) => (
                  <option key={range} value={range}>
                    {range}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField
            id="email"
            label="Email address"
            error={errors.email?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register('email')}
                className={`${inputClassName} ${errors.email ? invalidClassName : ''}`}
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
              />
            )}
          </FormField>

          <FormField
            id="phone"
            label="Phone number"
            error={errors.phone?.message}
            hint="Select your country code and enter your number."
          >
            {() => (
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <PhoneInput
                    international
                    defaultCountry="NG"
                    value={field.value || undefined}
                    onChange={(value) => field.onChange(value ?? '')}
                    onBlur={field.onBlur}
                    name={field.name}
                    placeholder="Enter your phone number"
                    className={`registration-phone ${errors.phone ? 'has-error' : ''}`}
                    numberInputProps={{
                      className: `${inputClassName} ${errors.phone ? invalidClassName : ''}`,
                    }}
                  />
                )}
              />
            )}
          </FormField>

          <FormField
            id="kingschatUsername"
            label="KingsChat username"
            error={errors.kingschatUsername?.message}
            // hint="You can enter it with or without the @ symbol."
          >
            {(field) => (
              <Input
                {...field}
                {...register('kingschatUsername')}
                className={`${inputClassName} ${errors.kingschatUsername ? invalidClassName : ''}`}
                placeholder="Enter your KingsChat username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            )}
          </FormField>
        </div>

        {/* Conference location */}
        <div className="grid gap-x-5 gap-y-6 border-t border-border/70 pt-8 dark:border-white/10 sm:grid-cols-2">
          <FormField
            id="country"
            label="Country"
            error={errors.country?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register('country')}
                className={`${inputClassName} ${errors.country ? invalidClassName : ''}`}
                placeholder="Enter your country"
                autoComplete="country-name"
              />
            )}
          </FormField>

          <FormField
            id="zoneId"
            label="Zone"
            error={
              errors.zoneId?.message ??
              (zones.isError ? 'We could not load the zones.' : undefined)
            }
          >
            {(field) => (
              <Select
                {...field}
                {...register('zoneId')}
                className={`${selectClassName} ${errors.zoneId ? invalidClassName : ''}`}
                disabled={zones.isPending || zones.isError}
              >
                <option value="">
                  {zones.isPending ? 'Loading zones…' : 'Select your zone'}
                </option>

                {zones.data?.map((zone) => (
                  <option key={zone.id} value={String(zone.id)}>
                    {zone.name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          {zones.isError && (
            <div className="sm:col-span-2">
              <button
                type="button"
                className="text-sm font-semibold text-primary underline underline-offset-4"
                onClick={() => void zones.refetch()}
              >
                Try loading zones again
              </button>
            </div>
          )}
        </div>

        {/* Parent or guardian: only for ages 13–18 */}
        {showGuardianFields && (
          <fieldset className="grid gap-x-5 gap-y-6 rounded-2xl border border-primary/20 bg-primary/[0.035] p-5 dark:border-primary/30 dark:bg-primary/10 sm:grid-cols-2 sm:p-6">
            <legend className="px-2 text-base font-bold">
              Parent or guardian
            </legend>

            <p className="text-sm leading-6 text-muted-foreground sm:col-span-2">
              Please provide the contact details of your parent or guardian.
            </p>

            <FormField
              id="guardianEmail"
              label="Parent or guardian email"
              error={errors.guardianEmail?.message}
            >
              {(field) => (
                <Input
                  {...field}
                  {...register('guardianEmail')}
                  className={`${inputClassName} ${errors.guardianEmail ? invalidClassName : ''}`}
                  type="email"
                  placeholder="Enter guardian's email"
                />
              )}
            </FormField>

            <FormField
              id="guardianPhone"
              label="Parent or guardian phone"
              error={errors.guardianPhone?.message}
            >
              {() => (
                <Controller
                  name="guardianPhone"
                  control={control}
                  render={({ field }) => (
                    <PhoneInput
                      international
                      defaultCountry="NG"
                      value={field.value || undefined}
                      onChange={(value) => field.onChange(value ?? '')}
                      onBlur={field.onBlur}
                      name={field.name}
                      placeholder="Enter guardian's phone number"
                      className={`registration-phone ${errors.guardianPhone ? 'has-error' : ''}`}
                      numberInputProps={{
                        className: `${inputClassName} ${errors.guardianPhone ? invalidClassName : ''}`,
                      }}
                    />
                  )}
                />
              )}
            </FormField>
          </fieldset>
        )}

        {/* Consent only for ages 13–18 */}
        {showGuardianFields && (
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-start gap-3">
              <input
                id="consent"
                type="checkbox"
                className="mt-1 size-5 shrink-0 cursor-pointer rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-invalid={Boolean(errors.consent)}
                aria-describedby={
                  errors.consent ? 'consent-error' : undefined
                }
                {...register('consent')}
              />

              <label
                htmlFor="consent"
                className="cursor-pointer text-sm leading-6 text-muted-foreground"
              >
                {consentStatement}
              </label>
            </div>

            {errors.consent && (
              <p
                id="consent-error"
                className="mt-2 text-sm font-medium text-destructive"
              >
                {errors.consent.message}
              </p>
            )}
          </div>
        )}

        {/* Honeypot */}
        <div
          aria-hidden
          className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
        >
          <label htmlFor="website">Leave this field empty</label>
          <input
            id="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register('website')}
          />
        </div>

        {mutation.isError && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
          >
            {submitErrorMessage(mutation.error)}
          </p>
        )}

        {/* Submit */}
        <div className="border-t border-border/70 pt-6 dark:border-white/10">
          <button
            type="submit"
            disabled={submitting}
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring enabled:hover:bg-foreground enabled:hover:text-background disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                Submitting…
              </>
            ) : (
              <>
                Register
                <ArrowUpRight
                  size={16}
                  aria-hidden
                  className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </>
            )}
          </button>

          <p className="mt-3 text-center text-xs leading-5 text-muted-foreground">
            Please review your details before submitting your registration.
          </p>
        </div>
      </form>
    </GlassCard>
  )
}
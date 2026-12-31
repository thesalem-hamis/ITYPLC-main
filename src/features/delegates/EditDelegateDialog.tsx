import { Loader2, Mail, Phone, User, X } from 'lucide-react'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DESIGNATIONS } from '@/types/domain'

interface EditDelegateDialogProps {
  row: {
    id: string
    first_name: string
    surname: string
    email: string | null
    phone: string | null
    kingschat_username: string | null
    designation: string | null
    title: string | null
    age_group: string | null
    country: string | null
  }
  onRequestClose: () => void
  onSaved: () => void
}

export function EditDelegateDialog({ row, onRequestClose, onSaved }: EditDelegateDialogProps) {
  const [draft, setDraft] = useState({
    first_name: row.first_name,
    surname: row.surname,
    email: row.email ?? '',
    phone: row.phone ?? '',
    kingschat_username: row.kingschat_username ?? '',
    designation: row.designation ?? '',
    title: row.title ?? '',
    age_group: row.age_group ?? '',
    country: row.country ?? '',
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setPending(true)

    try {
      const { error: updateError } = await supabase
        .from('registrations')
        .update({
          first_name: draft.first_name.trim() || row.first_name,
          surname: draft.surname.trim() || row.surname,
          email: draft.email.trim() || null,
          phone: draft.phone.trim() || null,
          kingschat_username: draft.kingschat_username.trim().replace(/^@+/, '') || null,
          designation: draft.designation.trim() || null,
          title: draft.title.trim() || null,
          age_group: draft.age_group.trim() || null,
          country: draft.country.trim() || null,
        })
        .eq('id', row.id)

      if (updateError) throw updateError

      onSaved()
      onRequestClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update delegate details.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-delegate-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onRequestClose()
      }}
    >
      <button
        type="button"
        className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-sm"
        onClick={onRequestClose}
        aria-label="Close modal"
      />
      <div className="relative mx-4 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-border bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <User aria-hidden className="size-5" />
            </span>
            <div>
              <h2 id="edit-delegate-title" className="font-semibold">
                Edit delegate details
              </h2>
              <p className="text-sm text-muted-foreground">
                Update {draft.first_name} {draft.surname}’s registration details.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={pending}
            aria-label="Close"
            onClick={onRequestClose}
          >
            <X aria-hidden />
          </Button>
        </div>

        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <form onSubmit={handleSave} className="mt-5 grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-first-name">
                First name
              </label>
              <Input
                id="edit-first-name"
                value={draft.first_name}
                onChange={(e) => setDraft({ ...draft, first_name: e.target.value })}
                placeholder="First name"
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-surname">
                Surname
              </label>
              <Input
                id="edit-surname"
                value={draft.surname}
                onChange={(e) => setDraft({ ...draft, surname: e.target.value })}
                placeholder="Surname"
                className="h-10"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-email">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="edit-email"
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                placeholder="Enter email"
                className="h-10 pl-9"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-phone">
              Phone number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="edit-phone"
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                placeholder="Enter phone number"
                className="h-10 pl-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-username">
                KingsChat username
              </label>
              <Input
                id="edit-username"
                value={draft.kingschat_username}
                onChange={(e) => setDraft({ ...draft, kingschat_username: e.target.value })}
                placeholder="@username"
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-designation">
                Designation
              </label>
              <Select
                value={draft.designation}
                onValueChange={(value) => setDraft({ ...draft, designation: value as string })}
              >
                <SelectTrigger id="edit-designation" className="h-10">
                  <SelectValue placeholder="Select designation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {DESIGNATIONS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">

              <label className="text-xs font-medium text-muted-foreground" htmlFor="edit-country">
                Country
              </label>
              <Input
                id="edit-country"
                value={draft.country}
                onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                placeholder="Enter country"
                className="h-10"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={onRequestClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={pending}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {pending ? <Loader2 className="mr-2 size-3.5 animate-spin" /> : null}
                Save changes
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

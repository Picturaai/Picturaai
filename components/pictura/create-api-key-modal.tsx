'use client'

import { Check, ChevronsUpDown, Copy, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export type KeyOwnerType = 'user' | 'service_account'
export type KeyPermissionLevel = 'all' | 'restricted' | 'read_only'

export interface CreateKeyFormState {
  ownedBy: KeyOwnerType
  name: string
  project: string
  expiration: string
  permissions: KeyPermissionLevel
}

interface CreateApiKeyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: CreateKeyFormState
  onFormChange: (next: CreateKeyFormState) => void
  creating: boolean
  newlyCreatedKey: string | null
  copiedKey: boolean
  onCopyKey: (text: string) => void
  onSubmit: () => void
  onDone: () => void
}

const PROJECTS = [
  'Default project',
  'Production',
  'Staging',
  'Pictura Studio',
]

const EXPIRATIONS = [
  'Never',
  '30 days',
  '90 days',
  '1 year',
]

export function CreateApiKeyModal({
  open,
  onOpenChange,
  form,
  onFormChange,
  creating,
  newlyCreatedKey,
  copiedKey,
  onCopyKey,
  onSubmit,
  onDone,
}: CreateApiKeyModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-[460px] rounded-3xl sm:rounded-2xl border border-border bg-card p-6 sm:p-7">
        <DialogHeader className="text-left space-y-1.5">
          <DialogTitle className="text-[22px] font-semibold tracking-tight text-foreground">
            {newlyCreatedKey ? 'Save your secret key' : 'Create new secret key'}
          </DialogTitle>
          {newlyCreatedKey && (
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Save this secret key somewhere safe. For security reasons, you won&apos;t be able to view it again through your Pictura account.
            </DialogDescription>
          )}
        </DialogHeader>

        {newlyCreatedKey ? (
          <div className="space-y-5 pt-2">
            <div className="rounded-2xl border border-primary/30 bg-secondary/55 p-4">
              <Label className="text-xs font-medium text-primary">Secret key</Label>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 rounded-xl border border-border bg-card px-3 py-2.5 font-mono text-xs break-all text-foreground">
                  {newlyCreatedKey}
                </code>
                <button
                  type="button"
                  onClick={() => onCopyKey(newlyCreatedKey)}
                  aria-label="Copy secret key"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-secondary transition-colors"
                >
                  {copiedKey ? (
                    <Check className="h-4 w-4 text-primary" strokeWidth={1.75} />
                  ) : (
                    <Copy className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onDone}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 transition-opacity"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            {/* Owned by segmented control */}
            <div>
              <Label className="text-sm font-semibold text-foreground">Owned by</Label>
              <div className="mt-2 inline-flex rounded-xl bg-secondary/80 p-1">
                <button
                  type="button"
                  onClick={() => onFormChange({ ...form, ownedBy: 'user' })}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                    form.ownedBy === 'user'
                      ? 'bg-card text-foreground border border-border/70'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  You
                </button>
                <button
                  type="button"
                  onClick={() => onFormChange({ ...form, ownedBy: 'service_account' })}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                    form.ownedBy === 'service_account'
                      ? 'bg-card text-foreground border border-border/70'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  Service account
                </button>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                {form.ownedBy === 'user'
                  ? 'This API key is tied to your user and can make requests against the selected project. If you are removed from the organization or project, this key will be disabled.'
                  : 'Service account keys belong to the project rather than an individual member, ideal for CI/CD and production servers.'}
              </p>
            </div>

            {/* Name Optional */}
            <div>
              <div className="flex items-center gap-1.5">
                <Label htmlFor="secret-key-name" className="text-sm font-semibold text-foreground">
                  Name
                </Label>
                <span className="text-sm text-muted-foreground">Optional</span>
              </div>
              <Input
                id="secret-key-name"
                value={form.name}
                onChange={(e) => onFormChange({ ...form, name: e.target.value })}
                placeholder="My Test Key"
                className="mt-2 h-11 rounded-xl border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/80"
              />
            </div>

            {/* Project Select with custom ChevronsUpDown */}
            <div>
              <Label htmlFor="secret-key-project" className="text-sm font-semibold text-foreground">
                Project
              </Label>
              <div className="relative mt-2">
                <select
                  id="secret-key-project"
                  value={form.project}
                  onChange={(e) => onFormChange({ ...form, project: e.target.value })}
                  className="appearance-none flex h-11 w-full rounded-xl border border-border bg-background pl-3.5 pr-10 text-sm text-foreground focus:border-primary focus:outline-none cursor-pointer"
                >
                  {PROJECTS.map((proj) => (
                    <option key={proj} value={proj}>
                      {proj}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
            </div>

            {/* Expiration Select with custom ChevronsUpDown */}
            <div>
              <Label htmlFor="secret-key-expiration" className="text-sm font-semibold text-foreground">
                Expiration
              </Label>
              <div className="relative mt-2">
                <select
                  id="secret-key-expiration"
                  value={form.expiration}
                  onChange={(e) => onFormChange({ ...form, expiration: e.target.value })}
                  className="appearance-none flex h-11 w-full rounded-xl border border-border bg-background pl-3.5 pr-10 text-sm text-foreground focus:border-primary focus:outline-none cursor-pointer"
                >
                  {EXPIRATIONS.map((exp) => (
                    <option key={exp} value={exp}>
                      {exp}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
            </div>

            {/* Permissions segmented control */}
            <div>
              <Label className="text-sm font-semibold text-foreground">Permissions</Label>
              <div className="mt-2 inline-flex rounded-xl bg-secondary/80 p-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'restricted', label: 'Restricted' },
                    { id: 'read_only', label: 'Read only' },
                  ] as const
                ).map((perm) => (
                  <button
                    key={perm.id}
                    type="button"
                    onClick={() => onFormChange({ ...form, permissions: perm.id })}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      form.permissions === perm.id
                        ? 'bg-card text-foreground border border-border/70'
                        : 'text-muted-foreground hover:text-foreground border border-transparent'
                    }`}
                  >
                    {perm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-secondary px-4 text-sm font-medium text-foreground hover:bg-secondary/80 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onSubmit}
                disabled={creating}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Create secret key
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

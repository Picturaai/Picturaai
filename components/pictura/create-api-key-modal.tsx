'use client'

import { Check, Copy, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
      <DialogContent className="sm:max-w-[460px] rounded-2xl border border-border bg-card p-6">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
            {newlyCreatedKey ? 'Save your secret key' : 'Create new secret key'}
          </DialogTitle>
          {newlyCreatedKey && (
            <DialogDescription className="text-xs text-muted-foreground">
              Save this secret key somewhere safe and accessible. For security reasons, you won&apos;t be able to view it again through your Pictura account.
            </DialogDescription>
          )}
        </DialogHeader>

        {newlyCreatedKey ? (
          <div className="space-y-4 pt-1">
            <div className="rounded-xl border border-primary/35 bg-[#F6EFE4] dark:bg-primary/[0.08] p-3.5">
              <Label className="text-xs font-medium text-primary">Secret key</Label>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 rounded-lg border border-border bg-card p-2.5 font-mono text-xs break-all text-foreground">
                  {newlyCreatedKey}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onCopyKey(newlyCreatedKey)}
                  className="h-9 rounded-lg border-border bg-card"
                >
                  {copiedKey ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <DialogFooter className="pt-1">
              <Button
                onClick={onDone}
                className="rounded-xl bg-foreground text-background hover:opacity-90 h-10 px-5 text-sm font-medium"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            {/* Owned by segmented toggle */}
            <div>
              <Label className="text-xs font-semibold text-foreground">Owned by</Label>
              <div className="mt-2 inline-flex rounded-xl border border-border bg-secondary/70 p-1">
                <button
                  type="button"
                  onClick={() => onFormChange({ ...form, ownedBy: 'user' })}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    form.ownedBy === 'user'
                      ? 'bg-card text-foreground border border-border'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  You
                </button>
                <button
                  type="button"
                  onClick={() => onFormChange({ ...form, ownedBy: 'service_account' })}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    form.ownedBy === 'service_account'
                      ? 'bg-card text-foreground border border-border'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  Service account
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {form.ownedBy === 'user'
                  ? 'This API key is tied to your user and can make requests against the selected project. If you are removed from the organization or project, this key will be disabled.'
                  : 'Service account keys belong to the project rather than an individual member, ideal for CI/CD and production servers.'}
              </p>
            </div>

            {/* Name (Optional) */}
            <div>
              <div className="flex items-center gap-1.5">
                <Label htmlFor="secret-key-name" className="text-xs font-semibold text-foreground">
                  Name
                </Label>
                <span className="text-xs text-muted-foreground">Optional</span>
              </div>
              <Input
                id="secret-key-name"
                value={form.name}
                onChange={(e) => onFormChange({ ...form, name: e.target.value })}
                placeholder="My Test Key"
                className="mt-1.5 h-10 rounded-xl border-border bg-background text-sm"
              />
            </div>

            {/* Project Select */}
            <div>
              <Label htmlFor="secret-key-project" className="text-xs font-semibold text-foreground">
                Project
              </Label>
              <select
                id="secret-key-project"
                value={form.project}
                onChange={(e) => onFormChange({ ...form, project: e.target.value })}
                className="mt-1.5 flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {PROJECTS.map((proj) => (
                  <option key={proj} value={proj}>
                    {proj}
                  </option>
                ))}
              </select>
            </div>

            {/* Expiration Select */}
            <div>
              <Label htmlFor="secret-key-expiration" className="text-xs font-semibold text-foreground">
                Expiration
              </Label>
              <select
                id="secret-key-expiration"
                value={form.expiration}
                onChange={(e) => onFormChange({ ...form, expiration: e.target.value })}
                className="mt-1.5 flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {EXPIRATIONS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </div>

            {/* Permissions segmented toggle */}
            <div>
              <Label className="text-xs font-semibold text-foreground">Permissions</Label>
              <div className="mt-2 inline-flex rounded-xl border border-border bg-secondary/70 p-1">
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
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      form.permissions === perm.id
                        ? 'bg-card text-foreground border border-border'
                        : 'text-muted-foreground hover:text-foreground border border-transparent'
                    }`}
                  >
                    {perm.label}
                  </button>
                ))}
              </div>
            </div>

            <DialogFooter className="flex flex-row justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl border-border bg-secondary/60 text-foreground hover:bg-secondary h-10 px-4 text-sm font-medium"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={onSubmit}
                disabled={creating}
                className="rounded-xl bg-foreground text-background hover:opacity-90 h-10 px-5 text-sm font-medium"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Create secret key
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

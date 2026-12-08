'use client'

import { Check, Copy, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export interface CreateKeyFormState {
  name: string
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

export function CreateApiKeyModal({ open, onOpenChange, form, onFormChange, creating, newlyCreatedKey, copiedKey, onCopyKey, onSubmit, onDone }: CreateApiKeyModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!creating) onOpenChange(next) }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[460px] rounded-3xl border-0 bg-card p-6 sm:p-7">
        <DialogHeader className="text-left space-y-2">
          <DialogTitle className="text-2xl font-semibold tracking-tight">{newlyCreatedKey ? 'Save your secret key' : 'Create an API key'}</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {newlyCreatedKey ? 'Copy this key now. For your security, it will not be shown again.' : 'Use a name you will recognise. Keys grant API access to your account. Keep them on your server, never in browser code.'}
          </DialogDescription>
        </DialogHeader>
        {newlyCreatedKey ? (
          <div className="space-y-5 pt-3">
            <div className="rounded-2xl bg-secondary p-4">
              <Label htmlFor="created-secret-key" className="text-xs font-medium">Secret key</Label>
              <div className="mt-2 flex items-start gap-2">
                <textarea id="created-secret-key" readOnly rows={3} value={newlyCreatedKey} onFocus={(event) => event.currentTarget.select()} className="min-w-0 flex-1 resize-none break-all bg-transparent font-mono text-xs leading-relaxed outline-none" style={{ userSelect: 'text' }} />
                <button type="button" onClick={() => onCopyKey(newlyCreatedKey)} aria-label="Copy secret key" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-card focus-visible:ring-2 focus-visible:ring-primary">{copiedKey ? <Check size={18} /> : <Copy size={18} />}</button>
              </div>
            </div>
            <button type="button" onClick={onDone} className="flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">Done</button>
          </div>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); onSubmit() }} className="space-y-5 pt-3">
            <div><Label htmlFor="secret-key-name">Key name <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Input id="secret-key-name" value={form.name} onChange={(event) => onFormChange({ name: event.target.value })} maxLength={80} placeholder="e.g. Production server" className="mt-2 h-11 rounded-xl border-0 bg-secondary" />
              <p className="mt-2 text-xs text-muted-foreground">Leave blank to use “Secret key”.</p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" disabled={creating} onClick={() => onOpenChange(false)} className="h-11 rounded-full bg-secondary px-5 text-sm">Cancel</button>
              <button type="submit" disabled={creating} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">{creating && <Loader2 className="h-4 w-4 animate-spin" />}Create secret key</button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

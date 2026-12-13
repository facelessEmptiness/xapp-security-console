import { useState } from 'react';
import { ALL_PERMISSIONS, type Permission } from '../../../shared/types';
import { Button } from '../../../shared/ui';

interface Props {
  /** Saved permissions; the parent remounts the editor (key) when they change */
  permissions: Permission[];
  readOnly: boolean;
  readOnlyReason?: string;
  isSaving: boolean;
  error?: string;
  onSave: (permissions: Permission[]) => void;
}

const sameSet = (a: Permission[], b: Permission[]) =>
  a.length === b.length && a.every((p) => b.includes(p));

export function PermissionEditor({
  permissions,
  readOnly,
  readOnlyReason,
  isSaving,
  error,
  onSave,
}: Props) {
  const [draft, setDraft] = useState<Permission[]>(permissions);
  const dirty = !sameSet(draft, permissions);

  const toggle = (p: Permission) =>
    setDraft((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        // Keep the canonical order of ALL_PERMISSIONS
        onSave(ALL_PERMISSIONS.filter((p) => draft.includes(p)));
      }}
    >
      <div className="permission-grid">
        {ALL_PERMISSIONS.map((p) => (
          <label key={p} className="checkbox">
            <input
              type="checkbox"
              checked={draft.includes(p)}
              disabled={readOnly || isSaving}
              onChange={() => toggle(p)}
            />
            <code>{p}</code>
          </label>
        ))}
      </div>
      {readOnly && readOnlyReason && <p className="muted">{readOnlyReason}</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!readOnly && (
        <div className="toolbar">
          <Button type="submit" disabled={!dirty || isSaving}>
            {isSaving ? 'Saving…' : 'Save permissions'}
          </Button>
          <Button
            variant="ghost"
            disabled={!dirty || isSaving}
            onClick={() => setDraft(permissions)}
          >
            Discard
          </Button>
        </div>
      )}
    </form>
  );
}

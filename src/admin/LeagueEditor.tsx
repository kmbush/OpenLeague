import { useEffect, useRef } from 'react'
import { PageHeader } from '@/components/Card'
import { applyTheme } from '@/lib/theme'
import type { League, Theme } from '@/lib/types'
import { useEntity } from './useEntity'
import { Field, LoadGate, SaveBar, numValue, parseNum } from './components'
import { hasErrors, validateLeague } from './validation'

const THEME_KEYS: Array<{ key: keyof Theme; label: string; hint: string }> = [
  { key: 'primary', label: 'Primary', hint: 'Links, buttons, active nav' },
  { key: 'accent', label: 'Accent', hint: 'Trophies, champions, charts' },
  { key: 'secondary', label: 'Secondary', hint: 'Last place / Sacko marks' },
]

export default function LeagueEditor() {
  const editor = useEntity('league')
  const { draft, setDraft } = editor

  // Live-preview theme edits across the whole app; restore the persisted theme
  // when leaving so an unsaved preview never lingers.
  const savedRef = useRef(editor.saved)
  savedRef.current = editor.saved
  useEffect(() => {
    if (draft) applyTheme(draft.theme)
  }, [draft])
  useEffect(
    () => () => {
      if (savedRef.current) applyTheme(savedRef.current.theme)
    },
    [],
  )

  const gate = LoadGate(editor)
  if (gate || !draft) return <>{gate}</>

  const errors = validateLeague(draft)
  const set = (patch: Partial<League>) => setDraft((d) => ({ ...d, ...patch }))
  const setTheme = (key: keyof Theme, value: string) =>
    setDraft((d) => ({ ...d, theme: { ...d.theme, [key]: value } }))

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="League settings"
        subtitle="The single league record: identity, current platform, and brand theme."
      />

      <div className="admin-form">
        <Field label="Name" htmlFor="lg-name" error={errors.name}>
          <input
            id="lg-name"
            className="admin-input"
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>

        <div className="admin-form__row">
          <Field label="Founded year" htmlFor="lg-founded" error={errors.founded_year}>
            <input
              id="lg-founded"
              className="admin-input"
              type="number"
              value={numValue(draft.founded_year)}
              onChange={(e) => set({ founded_year: parseNum(e.target.value) })}
            />
          </Field>
          <Field label="City" htmlFor="lg-city" error={errors.city}>
            <input
              id="lg-city"
              className="admin-input"
              value={draft.city}
              onChange={(e) => set({ city: e.target.value })}
            />
          </Field>
          <Field label="State" htmlFor="lg-state" error={errors.state}>
            <input
              id="lg-state"
              className="admin-input"
              value={draft.state}
              onChange={(e) => set({ state: e.target.value })}
            />
          </Field>
        </div>

        <div className="admin-form__row">
          <Field
            label="Current platform"
            htmlFor="lg-platform"
            error={errors.current_platform}
          >
            <input
              id="lg-platform"
              className="admin-input"
              value={draft.current_platform}
              onChange={(e) => set({ current_platform: e.target.value })}
            />
          </Field>
          <Field
            label="Logo URL"
            htmlFor="lg-logo"
            hint="Optional — leave blank to render the name as text."
          >
            <input
              id="lg-logo"
              className="admin-input"
              value={draft.logo_url ?? ''}
              onChange={(e) => set({ logo_url: e.target.value || null })}
            />
          </Field>
          <Field
            label="Favicon URL"
            htmlFor="lg-favicon"
            hint="Optional browser-tab icon — blank uses the generic placeholder."
          >
            <input
              id="lg-favicon"
              className="admin-input"
              value={draft.favicon_url ?? ''}
              onChange={(e) => set({ favicon_url: e.target.value || null })}
            />
          </Field>
        </div>

        <Field label="Description" htmlFor="lg-desc" error={errors.description}>
          <textarea
            id="lg-desc"
            className="admin-input admin-input--area"
            rows={3}
            value={draft.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </Field>

        <Field
          label="Team names"
          hint="Uncheck to hide all fantasy team names on the public site — they're also stripped from the build."
        >
          <label className="admin-check">
            <input
              type="checkbox"
              checked={draft.show_team_names !== false}
              onChange={(e) => set({ show_team_names: e.target.checked })}
            />
            Show team names publicly
          </label>
        </Field>

        <fieldset className="admin-fieldset">
          <legend className="admin-label">Theme (live preview)</legend>
          <div className="admin-form__row">
            {THEME_KEYS.map(({ key, label, hint }) => {
              const value = draft.theme[key]
              const error = errors[`theme.${key}`]
              return (
                <Field key={key} label={label} error={error} hint={hint}>
                  <div className="admin-color">
                    <span className="admin-swatch" style={{ background: value }} />
                    <input
                      className="admin-color__picker"
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'}
                      onChange={(e) => setTheme(key, e.target.value)}
                      aria-label={`${label} color picker`}
                    />
                    <input
                      className="admin-input admin-input--hex"
                      value={value}
                      onChange={(e) => setTheme(key, e.target.value)}
                      aria-label={`${label} hex`}
                    />
                  </div>
                </Field>
              )
            })}
          </div>
        </fieldset>
      </div>

      <SaveBar editor={editor} canSave={!hasErrors(errors)} />
    </>
  )
}

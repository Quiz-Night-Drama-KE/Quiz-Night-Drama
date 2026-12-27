# UX rules

Standing rules for new and changed UI.

## Forms and validation

- Validate every form on the server with a zod schema. Why: client checks can be skipped.
- Return errors keyed by field (`errors.<field>`); keep `FormMessage` for problems with the whole form (signed out, no permission). Why: people need to see which input to fix.
- Clear a field's error as soon as that field is edited, per result, so the next submit shows fresh errors. Why: a stale error reads as "still wrong".
- Mark required fields with `required` on the shared field, and match labels in tests with a regex (`/^Name/`). Why: the asterisk is part of the label's text.
- Use `noValidate` with your own messages, and the right `type`, `inputMode` and `autoComplete`. Why: the right keyboard and autofill, one error style.
- Keep submit enabled unless the input is plainly incomplete or unchanged, and disable it while pending. Why: prevents double sends without hiding what's wrong.
- Unsaved changes: a dialog asks "Discard unsaved changes?" only on an accidental close (Escape or a click outside) after something changed. Cancel and the X are deliberate and close straight away. Pages ask before leaving with unsaved changes. Destructive actions (delete, remove) always confirm.

## Accessibility

- Use `TextField`, `EmailField`, `PasswordField` or `FormField`; never a bare input with a placeholder as its name. Why: label, hint and error are wired for screen readers.
- Give icon-only buttons an `aria-label` that names the target ("Actions for Sam"). Why: many identical buttons are indistinguishable.
- Keep touch targets at least 44px on coarse pointers, and small buttons at least 40px with a mouse. Why: phones are the main device; 40px keeps dense rows usable.
- Announce results that appear without navigation (`role="status"`, `role="alert"`, `aria-live`). Why: screen reader users don't see them arrive.
- Put motion behind `motion-safe:` or rely on the global reduced-motion rule. Why: WCAG and comfort.
- Text and icons on pink use ink (`text-ink-900`), never indigo. Why: indigo on pink is low contrast and looks childish.
- No looping bounce on the trophy or team avatars on the live screens. Why: it reads as childish; entrances and the finale carry the energy.

## Progressive disclosure and consistency

- One primary button per view; put secondary and destructive actions in menus or outline buttons. Why: one clear next step.
- Reuse `components/ui` for the same job; don't copy it into a feature. Why: behaviour and wording stay the same.
- Say "quiz night" and "venue". Why: agreed product wording.

## Mobile first

- Build at 390px first and check for horizontal overflow with long names and emails (`min-w-0`, `wrap-anywhere`). Why: user content is unpredictable.
- Keep inputs at 16px or larger. Why: iOS zooms into smaller ones.

## Findings not fixed

- Automated checks cover: public and sign-in pages (`tests/e2e/public-pages.a11y.spec.ts`), signed-in pages and their create dialogs at 1280 and 390px (`tests/e2e/signed-in.a11y.spec.ts`), and the host, venue screen and phone at each stage of a night (`tests/e2e/full-game.spec.ts`), plus token contrast (`styles/tokens/colors.test.ts`). Not yet: a screen reader by hand (VoiceOver on iPhone and Mac), 200% zoom, and the import and question-library dialogs.

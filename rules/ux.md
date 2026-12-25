# UX rules

Standing rules for new and changed UI.

## Forms and validation

- Validate every form on the server with a zod schema. Why: client checks can be skipped.
- Return errors keyed by field (`errors.<field>`); keep `FormMessage` for problems with the whole form (signed out, no permission). Why: people need to see which input to fix.
- Clear a field's error as soon as that field is edited, per result, so the next submit shows fresh errors. Why: a stale error reads as "still wrong".
- Mark required fields with `required` on the shared field, and match labels in tests with a regex (`/^Name/`). Why: the asterisk is part of the label's text.
- Use `noValidate` with your own messages, and the right `type`, `inputMode` and `autoComplete`. Why: the right keyboard and autofill, one error style.
- Keep submit enabled unless the input is plainly incomplete or unchanged, and disable it while pending. Why: prevents double sends without hiding what's wrong.

## Accessibility

- Use `TextField`, `EmailField`, `PasswordField` or `FormField`; never a bare input with a placeholder as its name. Why: label, hint and error are wired for screen readers.
- Give icon-only buttons an `aria-label` that names the target ("Actions for Sam"). Why: many identical buttons are indistinguishable.
- Keep touch targets at least 44px on coarse pointers. Why: phones are the main device.
- Announce results that appear without navigation (`role="status"`, `role="alert"`, `aria-live`). Why: screen reader users don't see them arrive.
- Put motion behind `motion-safe:` or rely on the global reduced-motion rule. Why: WCAG and comfort.

## Progressive disclosure and consistency

- One primary button per view; put secondary and destructive actions in menus or outline buttons. Why: one clear next step.
- Reuse `components/ui` for the same job; don't copy it into a feature. Why: behaviour and wording stay the same.
- Say "quiz night" and "venue". Why: agreed product wording.

## Mobile first

- Build at 390px first and check for horizontal overflow with long names and emails (`min-w-0`, `wrap-anywhere`). Why: user content is unpredictable.
- Keep inputs at 16px or larger. Why: iOS zooms into smaller ones.

## Findings not fixed

- Account settings (name, organization name) show server errors in the card's message, not on the field. `features/account/SettingsLayout.tsx`
- Sign-up, sign-in, welcome, reset-password and join forms don't mark required fields; adding it changes many label queries, including end-to-end tests.
- `EditMemberDialog` shows any failed save on the Name field, including "signed out".
- Small buttons are 36px with a mouse (44px on touch); passes WCAG 2.2 AA (24px) but is under the guideline's 44px.
- No screen reader, contrast or 390px browser pass was done in this audit (code reading and component tests only).

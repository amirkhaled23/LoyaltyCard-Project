/**
 * Put the person on the field that stopped the form.
 *
 * A long form fails above the fold more often than not, and a message the
 * person cannot see reads as "nothing happened" - which is how a missing staff
 * PIN on onboarding looked like a dead button. Focus first, then scroll, so the
 * browser's own focus jump does not fight the smooth scroll.
 */
export function revealField(target: HTMLElement | null | undefined) {
  if (!target) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: "smooth", block: "center" });
}

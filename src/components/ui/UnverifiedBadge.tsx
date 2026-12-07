// SPDX-License-Identifier: MIT
/**
 * UnverifiedBadge.tsx — bilingual badge for unverified interpretation rules.
 * Signals to the user that this rule has not yet been signed off by a pandit.
 *
 * Accessibility: the badge carries `aria-describedby` pointing to a visually
 * hidden `<span>` with the full reason text, so screen readers announce it.
 */
interface UnverifiedBadgeProps {
  lang: 'en' | 'hi';
  ruleId: string;
}

export function UnverifiedBadge({ lang, ruleId }: UnverifiedBadgeProps) {
  const reasonId = `unverified-reason-${ruleId}`;
  const label = lang === 'hi' ? 'अपरीक्षित' : 'Unverified';
  const reason =
    lang === 'hi'
      ? 'यह नियम पंडित द्वारा सत्यापित नहीं हुआ है।'
      : 'This rule has not been signed off by a pandit.';

  return (
    <>
      <span
        className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200"
        aria-describedby={reasonId}
        data-testid="unverified-badge"
      >
        {label}
      </span>
      <span id={reasonId} className="sr-only">
        {reason}
      </span>
    </>
  );
}

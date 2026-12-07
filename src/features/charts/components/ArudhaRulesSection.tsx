// SPDX-License-Identifier: MIT
/**
 * ArudhaRulesSection.tsx — fired arudha rules with unverified badges.
 *
 * Renders each rule from `arudhaFacts.firedRules` as a card with bilingual
 * text, citation, and an amber "Unverified" badge when `rule.verified` is
 * false.
 */
import type { ArudhaFacts } from '@/services/answerCard/arudhaFacts';
import { UnverifiedBadge } from '@/components/ui/UnverifiedBadge';

interface ArudhaRulesSectionProps {
  facts: ArudhaFacts;
  lang: 'en' | 'hi';
}

export function ArudhaRulesSection({ facts, lang }: ArudhaRulesSectionProps) {
  const isHi = lang === 'hi';

  if (facts.firedRules.length === 0) {
    return (
      <div className="text-sm text-muted-foreground" data-testid="arudha-rules">
        {isHi
          ? 'इस कुण्डली में कोई आरूढ नियम सक्रिय नहीं।'
          : 'No arudha rules active for this chart.'}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="arudha-rules">
      <h4 className="text-sm font-semibold text-amber-900">
        {isHi ? 'आरूढ संकेत' : 'Arudha Signals'}
      </h4>
      {facts.firedRules.map((rule) => (
        <div
          key={rule.id}
          className="rounded border border-amber-100 bg-white p-3 text-sm shadow-sm"
        >
          <p className="text-foreground">
            {isHi ? rule.text.hi : rule.text.en}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{rule.citation}</span>
            {!rule.verified && (
              <UnverifiedBadge lang={isHi ? 'hi' : 'en'} ruleId={rule.id} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

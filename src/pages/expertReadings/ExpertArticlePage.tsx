/**
 * Expert Readings — article detail page (/expert-readings/:slug).
 *
 * Renders markdown with `marked` + DOMPurify — the same pipeline as
 * src/components/MarkdownViewer.tsx. Content is public-safe (no seed data).
 */

import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { ArrowLeft } from 'lucide-react';
import { getArticleBySlug } from '@/data/expertReadings/articles';

export default function ExpertArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? getArticleBySlug(slug) : undefined;

  const html = useMemo(() => {
    if (!article) return '';
    const parsed = String(marked.parse(article.body));
    return DOMPurify.sanitize(parsed);
  }, [article]);

  if (!article) {
    return (
      <main className="mx-auto max-w-4xl p-4 sm:p-6">
        <Link to="/expert-readings" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
          <ArrowLeft className="h-4 w-4" />
          Back to Expert Readings
        </Link>
        <p className="text-muted-foreground">Article not found.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <Link to="/expert-readings" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Expert Readings
      </Link>

      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          {article.title}
        </h1>
        <p className="mt-1 text-base italic text-muted-foreground">{article.titleHi}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          {article.author} · {article.publishedAt}
        </p>
        {article.credits.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            {article.credits.map((c) => (
              <li key={c.href + c.label}>
                <a
                  href={c.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-dotted hover:text-amber-700"
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>

      <article
        className="prose prose-slate max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </main>
  );
}

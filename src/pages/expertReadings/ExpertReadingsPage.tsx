/**
 * Expert Readings — list page (/expert-readings).
 *
 * Lists the curated expert articles. Content lives in
 * src/data/expertReadings/articles.ts and is public-safe (no seed data).
 */

import { Link } from 'react-router-dom';
import { BookOpen, Calendar, Tag } from 'lucide-react';
import { EXPERT_ARTICLES } from '@/data/expertReadings/articles';

export default function ExpertReadingsPage() {
  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <header className="mb-8">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          <BookOpen className="h-3.5 w-3.5" />
          Expert Readings
        </div>
        <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
          Expert Readings
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Curated readings of classical Jyotish rules and methods — re-tested
          against the engine, with method and caveats stated openly.
        </p>
      </header>

      <div className="grid gap-4">
        {EXPERT_ARTICLES.map((article) => (
          <Link
            key={article.slug}
            to={`/expert-readings/${article.slug}`}
            className="group rounded-2xl border border-amber-200/40 bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <h2 className="font-serif text-xl font-semibold leading-tight text-foreground group-hover:text-amber-700">
              {article.title}
            </h2>
            <p className="mt-1 text-sm italic text-muted-foreground">{article.titleHi}</p>
            <p className="mt-3 text-sm text-muted-foreground">{article.summary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {article.publishedAt}
              </span>
              {article.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5" />
                  {tag}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIcon } from '../components/tabler-icon';
import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { firstValueFrom, catchError, of } from 'rxjs';

/** Public blog listing. Fetches published posts from `/api/blog/`. */
@Component({
  selector: 'app-blog-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [RouterLink, TablerIcon, DatePipe],
  template: `
    <section class="py-20 px-6 relative border-t border-white/5">
      <div class="max-w-7xl mx-auto space-y-12">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div class="max-w-2xl space-y-3">
            <p class="text-xs font-medium tracking-wider text-[#3EB991]">
              Editorial Record
            </p>
            <h1 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight">
              Journal
            </h1>
            <p class="text-[#8C94A8] text-base font-light leading-relaxed">
              Published record. Compiled from public municipal, tribunal, and regulatory sources.
              No claim herein has been proven in court unless expressly noted as an upheld
              administrative finding.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          @if (loading()) {
            <div class="col-span-3 py-20 text-center text-[#8C94A8]">
              Loading record…
            </div>
          } @else if (posts().length === 0) {
            <div class="col-span-3 py-20 text-center text-[#8C94A8]">
              No published record.
            </div>
          } @else {
            @for (post of posts(); track post.slug) {
              <article class="roman-glass rounded-xl overflow-hidden flex flex-col">
                <div class="p-6 sm:p-8">
                  @if (post.category) {
                    <p class="text-xs font-medium tracking-wider text-[#3EB991] mb-2">
                      {{ post.category }}
                    </p>
                  }
                  <h2 class="font-heading text-xl sm:text-2xl font-bold text-[#F5FFFA] tracking-tight mb-3">
                    <a [routerLink]="['/blog', post.slug]" class="hover:text-[#3EB991] transition-colors">
                      {{ post.title }}
                    </a>
                  </h2>
                  <p class="text-[#CFD2DC] text-sm font-light leading-relaxed mb-4">
                    {{ post.summary }}
                  </p>
                  <div class="flex items-center justify-between text-xs text-[#8C94A8] mt-auto">
                    <span>{{ post.publishedAt | date:'mediumDate' }}</span>
                    <span>{{ post.wordCount }} words</span>
                  </div>
                </div>
              </article>
            }
          }
        </div>

        <div class="mt-12 text-center">
          <a routerLink="/" class="text-[#3EB991] hover:text-[#59dad1] transition-colors text-sm font-medium inline-flex items-center gap-1.5">
            <span>Return to Overview</span>
            <app-tabler-icon name="arrow-left" [size]="16" />
          </a>
        </div>
      </div>
    </section>
  `,
})
export class BlogListPage {
  private readonly http = inject(HttpClient);

  readonly posts = signal<{
    id: string;
    slug: string;
    title: string;
    category: string;
    summary: string;
    featuredImage: string | null;
    author: string | null;
    publishedAt: string;
    updatedAt: string;
    wordCount: number;
  }[]>([]);

  readonly loading = signal(true);

  constructor() {
    this.load();
  }

  private async load(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.get<{ posts: {
          id: string;
          slug: string;
          title: string;
          category: string;
          summary: string;
          featuredImage: string | null;
          author: string | null;
          publishedAt: string;
          updatedAt: string;
          wordCount: number;
        }[] }>('/api/blog/').pipe(catchError(() => of({ posts: [] }))),
      );
      this.posts.set(res.posts);
    } catch {
      this.posts.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}

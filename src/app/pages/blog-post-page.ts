import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  RESPONSE_INIT,
  OnInit,
} from '@angular/core';
import { TablerIcon } from '../components/tabler-icon';
import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { firstValueFrom, catchError, of } from 'rxjs';

/** View-model shape returned by `/api/blog/:slug`. */
interface BlogPostView {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  body: { heading: string; body: string }[];
  featuredImage: string | null;
  author: string | null;
  publishedAt: string;
  updatedAt: string;
  status: string;
  wordCount: number;
  metaDescription: string | null;
  sources: { claim: string; sourceUrl: string; substantiated: boolean }[];
}

/** Single blog post view (`/blog/:slug`). Renders published posts only;
 * drafts/missing → real HTTP 404. Deadpan corporate authority tone.
 */
@Component({
  selector: 'app-blog-post-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [TablerIcon, DatePipe],
  template: `
    @if (post && responseStatus === 200) {
      <article class="max-w-4xl mx-auto px-6 py-20">
        <header class="mb-12">
          @if (post.category) {
            <p class="text-xs font-medium tracking-wider text-[#3EB991]">
              {{ post.category }}
            </p>
          }
          <h1 class="font-heading text-3xl sm:text-5xl font-bold text-[#F5FFFA] tracking-tight leading-[1.15]">
            {{ post.title }}
          </h1>
          <p class="text-[#8C94A8] text-base font-light leading-relaxed mt-4 max-w-[65ch]">
            {{ post.summary }}
          </p>
          <div class="flex items-center justify-between text-xs text-[#8C94A8] mt-6 border-t border-white/10 pt-4">
            <div class="flex items-center gap-3">
              <app-tabler-icon name="clock" [size]="16" iconClass="text-[#3EB991]" />
              <span>{{ post.publishedAt | date:'mediumDate' }}</span>
            </div>
            <span>{{ post.wordCount }} words</span>
            @if (post.author) {
              <span>By {{ post.author }}</span>
            }
          </div>
        </header>

        <div class="text-[#E3E2E7] leading-relaxed text-base" [innerHTML]="bodyHtml">
        </div>

        @if (post.sources?.length) {
          <div class="mt-16 border-t border-white/10 pt-8">
            <h2 class="font-heading text-lg font-semibold text-[#F5FFFA] mb-4">Works cited</h2>
            <ol class="list-decimal pl-6 text-[#8C94A8] text-sm leading-relaxed space-y-3">
              @for (source of post.sources; track source.sourceUrl) {
                <li>
                  {{ source.claim }}
                  <a [href]="source.sourceUrl" class="text-[#3EB991] hover:underline ml-2" target="_blank" rel="noopener noreferrer">
                    <app-tabler-icon name="external-link" [size]="14" />
                  </a>
                </li>
              }
            </ol>
          </div>
        }
      </article>
    } @else {
      <section class="py-20 px-6 text-center">
        <h1 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight">
          404 — record not found
        </h1>
        <p class="text-[#8C94A8] mt-4">The requested record is unavailable or not yet published.</p>
      </section>
    }
  `,
})
export class BlogPostPage implements OnInit {
  @Input() slug?: string;

  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  post: BlogPostView | null = null;
  responseStatus = 200;

  constructor() {
    // Inputs not yet bound; fetch in ngOnInit.
  }

  ngOnInit(): void {
    const slug = this.slug;
    if (!slug) {
      if (this.responseInit) this.responseInit.status = 404;
      return;
    }

    this.load(slug);
  }

  private async load(slug: string): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.get<{ post: BlogPostView }>(`/api/blog/${slug}`).pipe(catchError(() => of({ post: null }))),
      );
      if (!res.post) {
        if (this.responseInit) this.responseInit.status = 404;
        this.responseStatus = 404;
        return;
      }
      if (this.responseInit) this.responseInit.status = 200;
      this.responseStatus = 200;
      this.post = res.post;
    } catch {
      if (this.responseInit) this.responseInit.status = 404;
      this.responseStatus = 404;
    }
  }

  /** Render authored sections as safe HTML. */
  get bodyHtml(): SafeHtml {
    const post = this.post;
    if (!post || !post.body) return this.sanitizer.bypassSecurityTrustHtml('');
    let html = '';
    for (const section of post.body) {
      if (section.heading) {
        html += `<h2 class="font-heading text-xl sm:text-2xl font-bold text-[#F5FFFA] mt-12 mb-4 tracking-tight">${this.escapeHtml(section.heading)}</h2>`;
      }
      if (section.body) {
        html += this.renderMarkdown(section.body);
      }
    }
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private renderMarkdown(text: string): string {
    const paras = text.split(/\n\n+/).filter((p) => p.trim() !== '');
    return paras.map((p) => `<p>${this.inlineMd(p.trim())}</p>`).join('');
  }

  /** Escape HTML first, then apply inline markdown so generated tags are not re-escaped. */
  private inlineMd(text: string): string {
    const escaped = this.escapeHtml(text);
    return escaped
      // Links: [text](url)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-[#3EB991] hover:underline" target="_blank" rel="noopener noreferrer">$1</a>')
      // Bold: **text**
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      // Italic: *text*
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      // Inline code: `code`
      .replace(/`([^`]+)`/g, '<code class="text-[#dfb7ff] bg-[#1a1b20] px-1 py-0.5 rounded">$1</code>');
  }

  private escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

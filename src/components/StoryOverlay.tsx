import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Compass, FolderGit2, Terminal } from 'lucide-react';
import { STORY_CHAPTERS } from '../types/city';
import { ChapterInfographic } from './ChapterInfographics';

gsap.registerPlugin(ScrollTrigger);

export type StoryOverlayProps = {
  chapterIndex: number;
  onChapterChange: (index: number) => void;
  onEnterControlRoom: () => void;
  onOpenGitHubLoader: () => void;
  onOpenOssSetup: () => void;
};

export function StoryOverlay({
  chapterIndex,
  onChapterChange,
  onEnterControlRoom,
  onOpenGitHubLoader,
  onOpenOssSetup,
}: StoryOverlayProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const onChapterRef = useRef(onChapterChange);
  onChapterRef.current = onChapterChange;

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      sectionRefs.current.forEach((sec, idx) => {
        if (!sec) return;
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => onChapterRef.current(idx),
          onEnterBack: () => onChapterRef.current(idx),
        });
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, []);

  const jumpToChapter = (idx: number) => {
    onChapterChange(idx);
    const target = sectionRefs.current[idx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div ref={scrollContainerRef} className="relative z-10 pointer-events-none">
      {/* Compact fixed chapter stepper along the right edge (desktop) */}
      <nav
        aria-label="Story chapters"
        className="pointer-events-auto fixed right-5 top-1/2 -translate-y-1/2 hidden md:flex flex-col gap-3 z-20"
      >
        {STORY_CHAPTERS.map((ch) => {
          const active = ch.index === chapterIndex;
          return (
            <button
              key={ch.index}
              type="button"
              onClick={() => jumpToChapter(ch.index)}
              aria-label={`Jump to ${ch.title}`}
              aria-current={active ? 'step' : undefined}
              className="group flex items-center justify-end gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-md px-1 py-0.5 cursor-pointer"
            >
              <span
                className={`text-[11px] font-mono-tabular whitespace-nowrap transition-opacity ${
                  active
                    ? 'opacity-100 text-slate-900 dark:text-slate-100 font-semibold'
                    : 'opacity-0 group-hover:opacity-80 text-slate-600 dark:text-slate-400'
                }`}
              >
                0{ch.index + 1}
              </span>
              <span
                className={`block h-2 transition-all rounded-full ${
                  active
                    ? 'w-7 bg-amber-500'
                    : 'w-2 bg-slate-400/60 dark:bg-slate-600 group-hover:bg-slate-600 dark:group-hover:bg-slate-400'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Four scroll chapters */}
      {STORY_CHAPTERS.map((chapter, idx) => {
        const isLast = idx === STORY_CHAPTERS.length - 1;
        return (
          <section
            key={chapter.index}
            ref={(el) => {
              sectionRefs.current[idx] = el;
            }}
            data-chapter={idx}
            className="min-h-screen w-full flex flex-col justify-end px-4 pb-8 pt-20 md:px-10 md:pb-12"
          >
            <div className="pointer-events-auto max-w-lg rounded-xl border border-slate-900/12 dark:border-slate-100/12 bg-[#FAF8F3]/95 dark:bg-[#0D1119]/94 p-5 md:p-6 shadow-xl">
              <p className="font-mono-tabular text-[11px] tracking-wide text-amber-600 dark:text-amber-400 mb-1.5">
                {chapter.subtitle}
              </p>
              <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance leading-tight mb-2.5">
                {chapter.title}
              </h1>
              <p className="text-xs md:text-sm leading-relaxed text-slate-700 dark:text-slate-300 mb-3.5">
                {chapter.description}
              </p>

              {/* Embedded Editorial Inline SVG Infographic */}
              <ChapterInfographic chapterIndex={idx} />

              <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 border-t border-slate-900/10 dark:border-slate-100/10 pt-2.5 mb-4">
                {chapter.callout}
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                {isLast ? (
                  <>
                    <button
                      type="button"
                      onClick={onOpenGitHubLoader}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs md:text-sm px-4 min-h-[44px] cc-transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FolderGit2 className="w-4 h-4" />
                      Load Your Repo
                    </button>
                    <button
                      type="button"
                      onClick={onOpenOssSetup}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/15 dark:border-slate-100/20 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs md:text-sm px-3.5 min-h-[44px] cc-transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Terminal className="w-4 h-4" />
                      Get CLI / GitHub Action
                    </button>
                    <button
                      type="button"
                      onClick={onEnterControlRoom}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      Explore Control Room
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => jumpToChapter(idx + 1)}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-950 font-medium text-xs md:text-sm px-4 min-h-[44px] cc-transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Next Chapter
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onEnterControlRoom}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/15 dark:border-slate-100/20 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs md:text-sm px-4 min-h-[44px] cc-transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Skip to Control Room
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

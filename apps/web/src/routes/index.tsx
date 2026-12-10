import { Button } from "@CampusOS/ui/components/button";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Calendar, ChevronRight, FileText, Layers, Sparkles, Users } from "lucide-react";

import { trpc } from "@/utils/trpc";

export const Route = createFileRoute("/")({
  component: HomeComponent,
});

const FEATURE_CELLS = [
  {
    title: "BEU Syllabus Explorer",
    description: "Browse semester-wise subjects, credits, and unit breakdowns in one calm view.",
    flag: "NEW",
    keycap: "S",
  },
  {
    title: "Previous Year Questions",
    description: "Filter past exam papers by subject code, year, and recurring module topics.",
    keycap: "P",
  },
  {
    title: "Classroom Sync",
    description: "Keep lecture notes, lab schedules, and department notices in lockstep.",
    keycap: "C",
  },
  {
    title: "Offline-First Mobile",
    description: "Carry your entire curriculum and saved papers across iOS and Android.",
    flag: "IMPROVED",
  },
  {
    title: "Quick Command Jump",
    description: "Jump straight to any subject code or unit without nested menus.",
    keycap: "⌘K",
  },
  {
    title: "Term Progress",
    description: "Track completed modules and exam readiness across every active course.",
  },
] as const;

function HomeComponent() {
  const healthCheck = useQuery(trpc.healthCheck.queryOptions());
  const isApiOnline = Boolean(healthCheck.data);

  return (
    <div className="relative overflow-x-clip">
      {/* Subtle sunlit radial wash behind hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-60 dark:opacity-20"
        style={{
          background:
            "radial-gradient(60% 70% at 50% 10%, rgb(255 217 140 / 0.45) 0%, rgb(252 122 155 / 0.14) 45%, transparent 80%)",
        }}
      />

      {/* Hero Section */}
      <section className="relative mx-auto max-w-[1200px] px-4 pt-16 pb-20 text-center sm:px-8 sm:pt-24 sm:pb-24">
        <h1 className="mx-auto max-w-4xl font-serif text-[clamp(2.75rem,1.5rem+4vw,4.75rem)] leading-[1.02] font-medium tracking-[-1.5px] text-foreground">
          Students, welcome home.
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-xl leading-8 font-normal text-[var(--sketch-ink-muted)] sm:text-2xl sm:leading-8">
          CampusOS brings your BEU syllabus, previous year questions, and classroom rhythm into a
          single, quiet workspace.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4">
          <div className="sketch-halo-hero">
            <Link to="/login">
              <Button size="lg" className="min-h-[47px] px-7">
                Get started for free
              </Button>
            </Link>
          </div>
          <p className="text-[13px] text-[var(--sketch-ink-muted)]">
            Synced across Web, iOS, and Android · Free for students
          </p>
        </div>

        {/* Promo strip + live API status */}
        <div className="mx-auto mt-14 flex max-w-[792px] flex-col items-start justify-between gap-4 rounded-[20px] bg-card px-7 py-4 text-left shadow-[0_1px_3px_rgb(0_0_0/0.04)] sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--sketch-label-peach)] text-foreground">
              <Sparkles className="size-5" />
            </div>
            <div>
              <p className="text-[17px] leading-6 font-semibold text-foreground">
                New in CampusOS: Complete BEU Syllabus &amp; PYQ Archive
              </p>
              <p className="text-sm text-[var(--sketch-ink-muted)]">
                Structured modules, unit weights, and instant search across semesters.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-full bg-[var(--sketch-chip-fill)] px-3 py-1.5 text-xs font-medium text-foreground">
            <span
              className={`size-2 rounded-full ${
                healthCheck.isLoading
                  ? "bg-amber-500"
                  : isApiOnline
                    ? "bg-emerald-500"
                    : "bg-rose-500"
              }`}
            />
            <span>
              {healthCheck.isLoading
                ? "Checking API"
                : isApiOnline
                  ? "API Connected"
                  : "API Offline"}
            </span>
          </div>
        </div>
      </section>

      {/* Quote Card */}
      <section className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
        <figure className="rounded-[20px] bg-card p-8 sm:p-[52px]">
          <div
            aria-hidden="true"
            className="mb-4 font-serif text-5xl leading-none text-[var(--sketch-mist)] select-none"
          >
            “
          </div>
          <blockquote className="max-w-3xl text-xl leading-7 font-medium text-[var(--sketch-ink-muted)]">
            Finally an academic workspace that doesn’t feel like a noisy spreadsheet. Every
            syllabus unit, past paper, and class update sits right where you expect it.
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-[var(--sketch-label-sky)] text-xs font-semibold text-foreground">
              CS
            </div>
            <div className="text-sm">
              <span className="font-semibold text-foreground">B.Tech Computer Science</span>
              <span className="text-[var(--sketch-ink-muted)]"> · Semester VI Student</span>
            </div>
          </figcaption>
        </figure>
      </section>

      {/* Chapter 1: STUDY (Peach Capsule) */}
      <section className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="sketch-capsule-design inline-flex h-[29px] items-center rounded-full px-3 text-xs font-semibold tracking-wider uppercase">
              Study
            </span>
            <h2 className="mt-4 font-serif text-[clamp(2.25rem,1.5rem+2.5vw,3.5rem)] leading-[1.06] font-medium tracking-[-1px] text-foreground">
              Coursework, organized.
            </h2>
            <p className="mt-3 text-xl leading-7 text-[var(--sketch-ink-muted)]">
              Every semester, subject code, and unit syllabus arranged with studio clarity.
            </p>
          </div>
          <Link to="/dashboard" className="shrink-0">
            <Button>Exploring in CampusOS</Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Wide Light Bento Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-[20px] bg-card px-8 pt-8 md:col-span-7">
            <div>
              <h3 className="font-sans text-[22px] leading-6 font-semibold text-foreground">
                Structured unit breakdowns
              </h3>
              <p className="mt-2 max-w-md text-base text-[var(--sketch-ink-muted)]">
                Navigate modules, lecture hours, and reference textbooks without digging through
                scanned PDFs.
              </p>
            </div>
            <div className="mt-8 translate-y-2 rounded-t-[16px] border border-b-0 border-border bg-[var(--sketch-canvas-soft)] p-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-semibold tracking-wide text-[var(--sketch-ink-muted)] uppercase">
                  CS-601 · Compiler Design
                </span>
                <span className="rounded-full bg-[var(--sketch-label-peach)] px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                  4 Credits
                </span>
              </div>
              <div className="mt-4 space-y-2.5">
                {["Module 1 · Lexical Analysis", "Module 2 · Syntax & Parsing", "Module 3 · Intermediate Code"].map(
                  (mod, idx) => (
                    <div
                      key={mod}
                      className="flex items-center justify-between rounded-[12px] bg-card px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-foreground">{mod}</span>
                      <span className="text-xs text-[var(--sketch-ink-muted)]">
                        {8 + idx * 2} hrs
                      </span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>

          {/* Dark Bento Card */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[20px] bg-[#000000] px-8 pt-8 text-white md:col-span-5">
            <div>
              <h3 className="font-sans text-[22px] leading-6 font-semibold text-white">
                Every paper indexed
              </h3>
              <p className="mt-2 text-base text-white/70">
                Previous year questions tagged by semester and topic weightage.
              </p>
            </div>

            <div className="mt-8 translate-y-2 rounded-t-[16px] border border-b-0 border-white/15 bg-white/5 p-5">
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-white/90">
                  <span className="flex items-center gap-2">
                    <FileText className="size-4 text-[var(--sketch-halo-amber)]" />
                    2024 End-Sem Paper
                  </span>
                  <span className="text-xs text-white/50">PDF</span>
                </div>
                <div className="flex items-center justify-between text-white/90">
                  <span className="flex items-center gap-2">
                    <FileText className="size-4 text-[var(--sketch-halo-pink)]" />
                    2023 End-Sem Paper
                  </span>
                  <span className="text-xs text-white/50">PDF</span>
                </div>
              </div>
            </div>

            <Link
              to="/dashboard"
              aria-label="Open paper archive"
              className="absolute right-5 bottom-5 flex size-9 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105"
            >
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Chapter 2: COLLABORATE (Sky Capsule) */}
      <section className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="sketch-capsule-collaborate inline-flex h-[29px] items-center rounded-full px-3 text-xs font-semibold tracking-wider uppercase">
              Collaborate
            </span>
            <h2 className="mt-4 font-serif text-[clamp(2.25rem,1.5rem+2.5vw,3.5rem)] leading-[1.06] font-medium tracking-[-1px] text-foreground">
              Built for campus life.
            </h2>
            <p className="mt-3 text-xl leading-7 text-[var(--sketch-ink-muted)]">
              Stay aligned with classmates, lab schedules, and shared study notes.
            </p>
          </div>
          <Link to="/dashboard" className="shrink-0">
            <Button>Open Classroom</Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Midnight Bento Card (text at bottom) */}
          <div className="sketch-bento-midnight flex flex-col justify-between overflow-hidden rounded-[20px] px-8 pb-8 md:col-span-5">
            <div className="-translate-y-2 rounded-b-[16px] border border-t-0 border-white/10 bg-white/5 p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-full bg-[var(--sketch-label-sky)] text-xs font-semibold text-[#141d33]">
                  <Users className="size-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Semester VI · Batch A</p>
                  <p className="text-xs text-white/60">142 students synced</p>
                </div>
              </div>
            </div>
            <div className="mt-10">
              <h3 className="font-sans text-[22px] leading-6 font-semibold text-white">
                Shared classroom rhythm
              </h3>
              <p className="mt-2 text-base text-white/75">
                Timetables, assignment deadlines, and lab updates synced in real time.
              </p>
            </div>
          </div>

          {/* Wide Light Bento Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-[20px] bg-card px-8 pt-8 md:col-span-7">
            <div>
              <h3 className="font-sans text-[22px] leading-6 font-semibold text-foreground">
                One account, web &amp; mobile
              </h3>
              <p className="mt-2 max-w-md text-base text-[var(--sketch-ink-muted)]">
                Start reviewing on your laptop and pick up the exact unit on your phone before
                class.
              </p>
            </div>
            <div className="mt-8 grid translate-y-2 grid-cols-2 gap-4 rounded-t-[16px] border border-b-0 border-border bg-[var(--sketch-canvas-soft)] p-5">
              <div className="rounded-[12px] bg-card p-4">
                <BookOpen className="size-5 text-foreground" />
                <p className="mt-3 text-sm font-semibold text-foreground">Syllabus Cache</p>
                <p className="mt-1 text-xs text-[var(--sketch-ink-muted)]">Instant offline access</p>
              </div>
              <div className="rounded-[12px] bg-card p-4">
                <Calendar className="size-5 text-foreground" />
                <p className="mt-3 text-sm font-semibold text-foreground">Exam Timeline</p>
                <p className="mt-1 text-xs text-[var(--sketch-ink-muted)]">Zero missed dates</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 3: PREPARE (Mint Capsule) */}
      <section className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="sketch-capsule-prototype inline-flex h-[29px] items-center rounded-full px-3 text-xs font-semibold tracking-wider uppercase">
              Prepare
            </span>
            <h2 className="mt-4 font-serif text-[clamp(2.25rem,1.5rem+2.5vw,3.5rem)] leading-[1.06] font-medium tracking-[-1px] text-foreground">
              Exam-ready, every term.
            </h2>
            <p className="mt-3 text-xl leading-7 text-[var(--sketch-ink-muted)]">
              Quiet tools that help you focus on high-yield concepts instead of clutter.
            </p>
          </div>
          <Link to="/login" className="shrink-0">
            <Button>Start Studying</Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Layers,
              title: "Topic Weightage",
              copy: "Spot recurring exam chapters at a glance across 5+ years of papers.",
            },
            {
              icon: BookOpen,
              title: "Clean Reading Mode",
              copy: "Distraction-free unit summaries with balanced typography.",
            },
            {
              icon: Sparkles,
              title: "Smart Revision",
              copy: "Track what you’ve mastered and what needs another pass.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-[20px] bg-card p-8">
              <div className="flex size-10 items-center justify-center rounded-[12px] bg-[var(--sketch-label-mint)] text-foreground">
                <item.icon className="size-5" />
              </div>
              <h3 className="mt-6 font-sans text-[22px] leading-6 font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2.5 text-base text-[var(--sketch-ink-muted)]">{item.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hairline Feature Grid */}
      <section id="features" className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
        <div className="mb-10">
          <h2 className="font-serif text-[clamp(2rem,1.4rem+2vw,3rem)] leading-[1.08] font-medium tracking-[-1px] text-foreground">
            Everything in the workspace
          </h2>
          <p className="mt-3 text-lg text-[var(--sketch-ink-muted)]">
            Designed with quiet hairline grids instead of noisy boxes.
          </p>
        </div>

        <div className="grid overflow-hidden rounded-[20px] border-t border-l border-border bg-[var(--sketch-canvas-soft)] sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_CELLS.map((cell) => (
            <div
              key={cell.title}
              className="flex flex-col justify-between border-r border-b border-border px-8 py-8 sm:px-10"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-sans text-base font-semibold text-foreground">
                      {cell.title}
                    </h3>
                    <ChevronRight className="size-4 text-[var(--sketch-ink-muted)]" />
                  </div>
                  {"flag" in cell && cell.flag && (
                    <span className="inline-flex h-5 items-center rounded-full bg-[var(--sketch-flag-amber)] px-1.5 text-[11px] font-semibold text-white uppercase">
                      {cell.flag}
                    </span>
                  )}
                  {"keycap" in cell && cell.keycap && (
                    <kbd className="inline-flex h-[26px] items-center rounded-[6px] border border-[var(--sketch-keycap-line)] bg-[var(--sketch-canvas-soft)] px-1.5 font-sans text-sm text-foreground">
                      {cell.keycap}
                    </kbd>
                  )}
                </div>
                <p className="mt-2.5 text-base leading-6 text-[var(--sketch-ink-muted)]">
                  {cell.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closing Sunset Halo CTA */}
      <section className="mx-auto max-w-[1200px] px-4 pb-24 text-center sm:px-8">
        <div className="rounded-[36px] bg-card px-6 py-16 sm:px-12 sm:py-20">
          <h2 className="mx-auto max-w-2xl font-serif text-[clamp(2.25rem,1.5rem+2.5vw,3.5rem)] leading-[1.04] font-medium tracking-[-1.5px] text-foreground">
            Ready for a calmer semester?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-[var(--sketch-ink-muted)]">
            Create your CampusOS account in seconds and sync your curriculum across devices.
          </p>
          <div className="mt-8 flex justify-center">
            <div className="sketch-halo-sunset">
              <Link to="/login">
                <Button size="lg" className="min-h-[47px] px-7">
                  Get started for free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

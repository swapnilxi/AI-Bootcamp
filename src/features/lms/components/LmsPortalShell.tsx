"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  Compass,
  Cpu,
  Flame,
  FolderGit2,
  GraduationCap,
  Layers,
  PlayCircle,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Target,
  Terminal,
  Zap,
} from "lucide-react";
import { StatTile } from "@/components/learning/primitives";
import { isInstructorRole } from "@/lib/roles";
import type { LmsPortalData, LmsWorkspaceCardData } from "../types";
import { LmsCourseCard } from "./LmsCourseCard";
import { useLmsPortal } from "../hooks/useLmsPortal";
import { lmsLinks } from "../links";
import { secondary } from "./workspaceStyles";

function WorkspaceShelf({ title, items, discovery }: { title: string; items: LmsWorkspaceCardData[]; discovery: string }) {
  return <section className="space-y-3">
    <h2 className="font-serif text-2xl text-cream">{title}</h2>
    {items.length === 0 ? <Link className={secondary} href={discovery}>Browse {title.replace("My ", "").toLowerCase()}</Link> : <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <li key={item.id}><Link href={item.href} className="editorial-card glow-tl block space-y-1 rounded-2xl p-5 focus-visible:outline-orange"><h3 className="font-heading text-lg font-semibold tracking-tight text-gold-metal">{item.title}</h3><p className="text-sm text-text-muted">{item.status}</p></Link></li>)}</ul>}
  </section>;
}

type PortalTab = "catalog" | "learning" | "ecosystem" | "studio";
type PriceFilter = "all" | "free" | "paid" | "subscriber";
type SortBy = "recommended" | "rating" | "popular";

const ECOSYSTEM_SURFACES = [
  {
    href: "/paths",
    title: "Career Paths & Simulations",
    description: "Structured roadmaps plus Microsoft & Apple company engineering simulations.",
    icon: Compass,
  },
  {
    href: "/labs",
    title: "AI Labs",
    description: "Hands-on sandboxes for prompting, RAG retrieval tuning, and multi-agent loops.",
    icon: Cpu,
  },
  {
    href: "/practice",
    title: "Practice Engine",
    description: "Adaptive concept, debugging, coding, and architecture drills.",
    icon: Terminal,
  },
  {
    href: "/projects",
    title: "Production Projects",
    description: "5-stage engineering builds with architecture reviews and submissions.",
    icon: FolderGit2,
  },
  {
    href: "/bootcamp",
    title: "12-Week Bootcamp",
    description: "Week-by-week cohort curriculum, deliverables, and live demos.",
    icon: GraduationCap,
  },
  {
    href: "/progress",
    title: "Skill Graph",
    description: "Mastery map across Python, ML, Transformers, RAG, Agents, and Evals.",
    icon: Layers,
  },
];

export function LmsPortalShell({ initialData }: { initialData: LmsPortalData }) {
  const { data: liveData, refetch } = useLmsPortal(initialData);
  const portal = liveData ?? initialData;

  const isCreator = isInstructorRole(portal.user?.role);
  const hasContinuation = !!(portal.continueLearning || portal.workspaceNext);
  const earnedCertificates = [...portal.certificates.map((cert) => ({ code: cert.code, title: cert.courseTitle, issuedAt: cert.issuedAt })), ...portal.trackCertificates]
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  const [activeTab, setActiveTab] = useState<PortalTab>(
    portal.signedIn ? "learning" : "catalog"
  );
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<string>("ALL");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("recommended");

  const availableKinds = useMemo(() => {
    const set = new Set(portal.catalogCourses.map((c) => c.kind));
    return ["ALL", ...Array.from(set)];
  }, [portal.catalogCourses]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = portal.catalogCourses.filter((c) => {
      if (kindFilter !== "ALL" && c.kind !== kindFilter) return false;
      if (priceFilter === "free" && (c.price > 0 || c.isSubscriberOnly)) return false;
      if (priceFilter === "paid" && c.price <= 0) return false;
      if (priceFilter === "subscriber" && !c.isSubscriberOnly) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.pathTitle && c.pathTitle.toLowerCase().includes(q)) ||
        (c.instructor?.name && c.instructor.name.toLowerCase().includes(q))
      );
    });

    if (sortBy === "rating") {
      return [...list].sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount);
    }
    if (sortBy === "popular") {
      return [...list].sort((a, b) => b.enrollmentCount - a.enrollmentCount);
    }
    return list;
  }, [portal.catalogCourses, search, kindFilter, priceFilter, sortBy]);

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Header */}
      <header className="flex flex-col gap-6 border-b border-black-line pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange/30 bg-orange/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-orange">
            <Sparkles className="h-3.5 w-3.5" />
            Learning Management System
          </span>
          <h1 className="font-serif text-4xl font-normal leading-tight text-cream sm:text-5xl">
            {portal.signedIn
              ? `Welcome back, ${portal.user?.name?.split(" ")[0] || "Engineer"}`
              : "AI Bootcamp Learning Portal"}
          </h1>
          <p className="text-base leading-relaxed text-text-muted">
            Courses, modular video &amp; AI lessons, Q&amp;A, timestamped notes, mastery quizzes, and verifiable certificates in one portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {portal.signedIn && portal.user && (
            <div className="flex items-center gap-3 rounded-full border border-cream/15 bg-[#141210] px-4 py-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-orange tabular-nums">
                <Flame className="h-4 w-4" />
                {portal.user.streakDays}d streak
              </span>
              <span className="opacity-30">|</span>
              <span className="inline-flex items-center gap-1 font-semibold text-cream tabular-nums">
                <Zap className="h-4 w-4 text-orange" />
                {portal.user.xp} XP
              </span>
            </div>
          )}
          {isCreator && (
            <Link
              href="/courses/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Course
            </Link>
          )}
        </div>
      </header>

      {/* Stationary Continue Learning Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)]" />
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-orange">
              <Target className="h-3.5 w-3.5" />
              {hasContinuation ? "Continue Learning" : "Recommended Next Step"}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-cream">{portal.nextAction.label}</h2>
            <p className="text-sm leading-relaxed text-text-muted">{portal.nextAction.reason}</p>
          </div>
          <Link
            href={portal.nextAction.href}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] hover:-translate-y-0.5 transition-all"
          >
            <PlayCircle className="h-4 w-4" />
            <span>{hasContinuation ? "Continue" : "Get Started"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {hasContinuation && <section className="flex flex-wrap items-center gap-3" aria-label="Recommended next steps">
        <span className="text-sm text-text-muted">Recommended next steps</span>
        {portal.workspaceNext?.kind === "path" ? <Link className={secondary} href="/certifications">Explore certifications</Link> : <Link className={secondary} href="/paths">Choose a learning path</Link>}
        {portal.canReview && <Link className={secondary} href="/lms/reviews">Review submissions</Link>}
      </section>}
      {portal.canReview && !hasContinuation && <Link className={secondary} href="/lms/reviews">Review submissions</Link>}
      {/* KPI Tiles */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Enrolled Courses"
          value={portal.signedIn ? portal.stats.enrolledCount : portal.catalogCourses.length}
          hint={portal.signedIn ? `${portal.stats.completedCoursesCount} completed` : "Available to enroll"}
        />
        <StatTile
          label="Lessons Completed"
          value={portal.stats.lessonsCompleted}
          hint={portal.signedIn ? "Tracked across curriculum" : "Sign in to save progress"}
        />
        <StatTile
          label="Certificates Earned"
          value={portal.stats.certificatesCount}
          hint="Verifiable completion credentials"
        />
        <StatTile
          label="Learning Time"
          value={`${Number(portal.learningMinutes.toFixed(1))} min`}
          hint="Tracked in active workspaces"
        />
      </section>

      {/* Main Portal Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("learning")}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "learning"
                ? "bg-orange text-white shadow-md shadow-orange/20"
                : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
            }`}
          >
            My Learning
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "catalog"
                ? "bg-orange text-white shadow-md shadow-orange/20"
                : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
            }`}
          >
            Explore Catalog ({portal.catalogCourses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ecosystem")}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "ecosystem"
                ? "bg-orange text-white shadow-md shadow-orange/20"
                : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
            }`}
          >
            Paths, Labs &amp; Projects
          </button>
          {isCreator && (
            <button
              type="button"
              onClick={() => setActiveTab("studio")}
              className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "studio"
                  ? "bg-orange text-white shadow-md shadow-orange/20"
                  : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
              }`}
            >
              Creator Studio ({portal.teachingCourses.length})
            </button>
          )}
        </div>
      </div>

      {/* TAB: MY LEARNING */}
      {activeTab === "learning" && (
        <div className="space-y-10">
          {!portal.signedIn ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-10 text-center space-y-4">
              <BookOpen className="mx-auto h-8 w-8 text-orange" />
              <h2 className="font-serif text-2xl text-cream">Sign in to open your learning workspace</h2>
              <p className="mx-auto max-w-md text-sm text-text-muted">
                Track enrolled courses, resume lessons right where you left off, save notes, and earn completion certificates.
              </p>
              <div className="flex justify-center gap-3">
                <Link
                  href="/login?callbackUrl=/lms"
                  className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
                >
                  Sign In
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab("catalog")}
                  className="rounded-full border border-cream/20 bg-white/[0.02] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream cursor-pointer"
                >
                  Browse Catalog
                </button>
              </div>
            </div>
          ) : <>
            <WorkspaceShelf title="My Paths" discovery="/paths" items={portal.myPaths} />
            <WorkspaceShelf title="My Projects" discovery="/projects" items={portal.myProjects} />
            <WorkspaceShelf title="My Simulations" discovery="/paths/company-simulation" items={portal.mySimulations} />
            <section className="space-y-4"><h2 className="font-serif text-2xl text-cream">My Courses</h2>
            {portal.enrolledCourses.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-10 text-center space-y-4">
              <BookOpen className="mx-auto h-8 w-8 text-orange" />
              <h2 className="font-serif text-2xl text-cream">Your learning shelf is empty</h2>
              <p className="mx-auto max-w-md text-sm text-text-muted">
                Enroll in any free or pro AI engineering course to start tracking modules, quizzes, and certificates.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("catalog")}
                className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] cursor-pointer"
              >
                Explore Course Catalog
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {portal.enrolledCourses.map((course) => (
                <LmsCourseCard key={course.id} course={course} onEnrolled={refetch} />
              ))}
            </div>
          )}
            </section>
          </>}

          {/* Earned Certificates */}
          {earnedCertificates.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
                <Award className="h-5 w-5 text-emerald-300" />
                <h2 className="font-serif text-2xl text-cream">Your Certificates</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {earnedCertificates.map((cert) => (
                  <Link
                    key={cert.code}
                    href={lmsLinks.certificate(cert.code)}
                    className="editorial-card glow-tl flex items-center justify-between gap-4 rounded-2xl p-5 hover:border-emerald-500/45 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="font-mono text-[11px] text-emerald-300">{cert.code}</span>
                      <h3 className="truncate font-heading text-base font-semibold text-cream">
                        {cert.title}
                      </h3>
                      <p className="text-xs text-text-muted">
                        Issued {new Date(cert.issuedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                    <Award className="h-6 w-6 shrink-0 text-emerald-300" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Bookmarks + Live Events */}
          {(portal.recentBookmarks.length > 0 || portal.upcomingEvents.length > 0) && (
            <section className="grid gap-6 lg:grid-cols-2">
              {portal.recentBookmarks.length > 0 && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-4 w-4 text-orange" />
                    <h3 className="font-serif text-xl text-cream">Saved Library</h3>
                  </div>
                  <div className="space-y-2">
                    {portal.recentBookmarks.map((b) => (
                      <Link
                        key={b.id}
                        href={b.href}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream hover:border-orange/40"
                      >
                        <span className="truncate">{b.label}</span>
                        <span className="ml-2 text-[10px] uppercase tracking-wider text-text-muted">
                          {b.kind}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {portal.upcomingEvents.length > 0 && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-orange" />
                      <h3 className="font-serif text-xl text-cream">Upcoming Live Sessions</h3>
                    </div>
                    <Link href="/events" className="text-xs text-orange hover:underline">
                      All events
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {portal.upcomingEvents.map((ev) => (
                      <Link
                        key={ev.id}
                        href={`/events/${ev.id}`}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream hover:border-orange/40"
                      >
                        <span className="truncate">{ev.title}</span>
                        <span className="ml-2 shrink-0 text-xs text-text-muted">
                          {new Date(ev.startsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB: EXPLORE CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-6">
          {/* Search + Filters */}
          <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#141210] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted/50" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search courses, instructors, or tracks..."
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] py-2.5 pl-10 pr-4 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={priceFilter}
                  onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
                  className="rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-3 py-2 text-xs text-cream focus:border-orange focus:outline-none"
                >
                  <option value="all">All Access</option>
                  <option value="free">Free Courses</option>
                  <option value="paid">Paid Courses</option>
                  <option value="subscriber">Subscriber Tier</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortBy)}
                  className="rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-3 py-2 text-xs text-cream focus:border-orange focus:outline-none"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rating">Highest Rated</option>
                  <option value="popular">Most Enrolled</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {availableKinds.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    kindFilter === k
                      ? "bg-orange text-white"
                      : "border border-white/[0.08] bg-white/[0.02] text-text-muted hover:text-cream"
                  }`}
                >
                  {k === "ALL" ? "All Categories" : k.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-12 text-center space-y-3">
              <BookOpen className="mx-auto h-8 w-8 text-orange/70" />
              <h3 className="font-serif text-xl text-cream">No courses match those filters</h3>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setKindFilter("ALL");
                  setPriceFilter("all");
                }}
                className="text-xs font-semibold uppercase tracking-wider text-orange hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((course) => (
                <LmsCourseCard key={course.id} course={course} onEnrolled={refetch} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: PATHS, LABS & PROJECTS */}
      {activeTab === "ecosystem" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ECOSYSTEM_SURFACES.map((item) => {
            const IconComp = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="editorial-card glow-tl group flex items-start gap-4 rounded-2xl p-6 hover:border-orange/45 transition-colors"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange/30 bg-orange/10 text-orange">
                  <IconComp className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-semibold text-cream group-hover:text-orange transition-colors">
                      {item.title}
                    </h3>
                    <ArrowRight className="h-4 w-4 shrink-0 text-text-muted group-hover:translate-x-0.5 group-hover:text-orange transition-all" />
                  </div>
                  <p className="text-xs leading-relaxed text-text-muted">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* TAB: CREATOR STUDIO */}
      {activeTab === "studio" && isCreator && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-cream">Instructor Course Studio</h2>
              <p className="text-xs text-text-muted">
                Organize course sections, attach downloadable resources, broadcast announcements, and track completion funnels.
              </p>
            </div>
            <Link
              href="/courses/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Course
            </Link>
          </div>

          {portal.teachingCourses.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-10 text-center space-y-3">
              <p className="text-sm text-text-muted">You haven&apos;t created or been assigned a course yet.</p>
              <Link
                href="/courses/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-orange px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Create Your First Course
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {portal.teachingCourses.map((c) => (
                <div
                  key={c.id}
                  className="editorial-card glow-tl flex flex-col justify-between gap-4 rounded-2xl p-6"
                >
                  <div className="space-y-2">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-orange">
                      {c.moduleCount} sections · {c.lessonCount} lessons
                    </span>
                    <h3 className="font-heading text-lg font-semibold tracking-tight text-gold-metal">
                      {c.title}
                    </h3>
                    <p className="text-xs text-text-muted">
                      {c.enrollmentCount} enrolled · {c.reviewCount} reviews
                      {c.reviewCount > 0 ? ` (${c.ratingAvg.toFixed(1)}★)` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
                    <Link
                      href={`/lms/studio/${c.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      Manage Studio
                    </Link>
                    <Link
                      href={`/lms/course/${c.id}`}
                      className="rounded-full border border-cream/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10"
                    >
                      Player
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

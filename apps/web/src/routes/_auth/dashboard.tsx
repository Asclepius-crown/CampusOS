import { Button } from "@CampusOS/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@CampusOS/ui/components/card";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, FileText, Sparkles } from "lucide-react";

import { trpc } from "@/utils/trpc";

export const Route = createFileRoute("/_auth/dashboard")({
  component: RouteComponent,
});

function RouteComponent() {
  const { session } = Route.useRouteContext();
  const privateData = useQuery(trpc.privateData.queryOptions());

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <span className="sketch-capsule-design inline-flex h-[29px] items-center rounded-full px-3 text-xs font-semibold tracking-wider uppercase">
            Workspace
          </span>
          <h1 className="mt-4 font-serif text-[44px] leading-[48px] font-medium tracking-[-1px] text-foreground">
            Welcome, {session.data?.user.name ?? "Student"}
          </h1>
          <p className="mt-2 text-lg text-[var(--sketch-ink-muted)]">
            {privateData.data?.message ?? "Your academic workspace is synced and ready."}
          </p>
        </div>

        <Link to="/">
          <Button variant="outline" size="sm">
            Back to overview
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-[12px] bg-[var(--sketch-label-peach)] text-foreground">
              <BookOpen className="size-5" />
            </div>
            <CardTitle>Active Syllabus</CardTitle>
            <CardDescription>Browse BEU modules, credit weights, and reading lists.</CardDescription>
          </CardHeader>
          <CardContent className="pb-8">
            <span className="inline-flex h-8 items-center rounded-full bg-[var(--sketch-chip-fill)] px-3 text-xs font-medium text-foreground">
              Synced with mobile
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-[12px] bg-[var(--sketch-label-mint)] text-foreground">
              <FileText className="size-5" />
            </div>
            <CardTitle>Question Bank</CardTitle>
            <CardDescription>Review previous year end-semester papers by unit.</CardDescription>
          </CardHeader>
          <CardContent className="pb-8">
            <span className="inline-flex h-8 items-center rounded-full bg-[var(--sketch-chip-fill)] px-3 text-xs font-medium text-foreground">
              Archive ready
            </span>
          </CardContent>
        </Card>

        <Card className="sketch-bento-midnight">
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-[12px] bg-white/15 text-white">
              <Sparkles className="size-5" />
            </div>
            <CardTitle className="text-white">Session Status</CardTitle>
            <CardDescription className="text-white/70">
              {session.data?.user.email ?? "Authenticated session"}
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-8">
            <span className="inline-flex h-8 items-center rounded-full bg-white/15 px-3 text-xs font-medium text-white">
              Connected
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

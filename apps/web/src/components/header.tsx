import { Button } from "@CampusOS/ui/components/button";
import { Link } from "@tanstack/react-router";
import { ArrowDownToLine, Menu, X } from "lucide-react";
import { useState } from "react";

import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

function CampusMark() {
  return (
    <svg
      width="26"
      height="24"
      viewBox="0 0 26 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M5.5 2.5L13 1L20.5 2.5L25 8.5L13 22.5L1 8.5L5.5 2.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M1 8.5H25M5.5 2.5L8.5 8.5L13 22.5L17.5 8.5L20.5 2.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { to: "/", label: "Overview" },
    { to: "/dashboard", label: "Dashboard" },
  ] as const;

  return (
    <header className="sticky top-0 z-40 bg-[var(--sketch-canvas)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-10">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-foreground"
          >
            <CampusMark />
            <span>CampusOS</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            {links.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="text-base leading-4 font-semibold text-foreground/80 transition-colors hover:text-foreground [&.active]:text-foreground"
              >
                {label}
              </Link>
            ))}
            <a
              href="#features"
              className="text-base leading-4 font-semibold text-foreground/80 transition-colors hover:text-foreground"
            >
              Features
            </a>
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <ModeToggle />
          <UserMenu />
          <Link to="/login">
            <Button className="min-h-[47px] pr-4 pl-6">
              <span>Get started</span>
              <ArrowDownToLine className="size-4 opacity-90" />
            </Button>
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ModeToggle />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-[var(--sketch-canvas)] px-4 py-6 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-4">
            {links.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className="text-base font-semibold text-foreground"
              >
                {label}
              </Link>
            ))}
            <a
              href="#features"
              onClick={() => setMobileOpen(false)}
              className="text-base font-semibold text-foreground"
            >
              Features
            </a>
            <div className="mt-2 flex flex-col gap-3 border-t border-border pt-4">
              <UserMenu />
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">
                  <span>Get started</span>
                  <ArrowDownToLine className="size-4" />
                </Button>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

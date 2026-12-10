import { Button } from "@CampusOS/ui/components/button";
import { Input } from "@CampusOS/ui/components/input";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Syllabus Explorer", to: "/" },
      { label: "Previous Year Questions", to: "/" },
      { label: "Dashboard", to: "/dashboard" },
      { label: "Mobile App", to: "/" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "BEU Curriculum", to: "/" },
      { label: "Study Guides", to: "/" },
      { label: "Keyboard Shortcuts", to: "/" },
      { label: "Release Notes", to: "/" },
    ],
  },
  {
    title: "Campus",
    links: [
      { label: "Classroom Sync", to: "/dashboard" },
      { label: "Department Hubs", to: "/dashboard" },
      { label: "Exam Calendar", to: "/dashboard" },
      { label: "Sign In", to: "/login" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "Design System", to: "/" },
      { label: "Privacy", to: "/" },
      { label: "Terms", to: "/" },
      { label: "Support", to: "/" },
    ],
  },
] as const;

export default function Footer() {
  const [email, setEmail] = useState("");

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success("Subscribed to CampusOS term updates.");
    setEmail("");
  }

  return (
    <footer className="border-t border-border bg-[var(--sketch-canvas-soft)] px-4 py-16 sm:px-8">
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col justify-between gap-8 border-b border-border pb-12 lg:flex-row lg:items-center">
          <div className="max-w-md space-y-1.5">
            <h3 className="font-sans text-[17px] leading-6 font-semibold text-foreground">
              Stay in sync with CampusOS
            </h3>
            <p className="text-[15px] leading-6 text-[var(--sketch-ink-soft)]">
              Term updates, syllabus revisions, and new study tools — delivered quietly.
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              aria-label="Email address"
              required
              className="flex-1"
            />
            <Button type="submit" size="lg">
              Sign up
            </Button>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-8 py-12 sm:grid-cols-4">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="space-y-3">
              <p className="text-[15px] font-semibold text-foreground">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="text-[15px] leading-6 text-[var(--sketch-ink-muted)] transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-8 text-[13px] text-[var(--sketch-ink-muted)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CampusOS. Crafted for focused study.</p>
          <p>Inspired by the Sketch design language.</p>
        </div>
      </div>
    </footer>
  );
}

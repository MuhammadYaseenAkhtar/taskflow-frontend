import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router";
import { Menu, X, ArrowRight, LogIn } from "lucide-react";
import { ThemeToggle } from "@/features/theme/ThemeToggle";

interface LandingNavbarProps {
  /** Smooth-scroll to a section ID */
  onNavClick?: (sectionId: string) => void;
}

const navLinks = [
  { label: "Overview", href: "#overview" },
  { label: "Backend", href: "#architecture" },
  { label: "Frontend", href: "#features" },
];

export function LandingNavbar({ onNavClick }: LandingNavbarProps) {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Track scroll position for sticky style
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on resize
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Close mobile menu on escape
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const handleNavClick = useCallback(
    (sectionId: string) => {
      setMobileOpen(false);
      onNavClick?.(sectionId);
    },
    [onNavClick],
  );

  // ── Theme-aware color variants ──
  const scrolledText = scrolled ? "text-foreground" : "text-white";
  const scrolledTextMuted = scrolled ? "text-muted-foreground" : "text-white/70";
  const scrolledTextMuted2 = scrolled ? "text-muted-foreground" : "text-white/80";
  const scrolledHoverBg = scrolled
    ? "hover:bg-accent hover:text-foreground"
    : "hover:bg-white/10 hover:text-white";

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b bg-background/80 shadow-xs backdrop-blur-xl supports-backdrop-filter:bg-background/60"
          : "border-b border-white/[0.10] bg-violet-950/20 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="flex cursor-pointer items-center gap-2.5 transition-opacity hover:opacity-80"
        >
          <img
            src="/favicon.svg"
            alt="TaskFlow"
            className="size-7 drop-shadow-lg sm:size-8"
          />
          <span className={`text-lg font-bold tracking-tight ${scrolledText}`}>
            TaskFlow
          </span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <button
              key={link.href}
              onClick={() => handleNavClick(link.href.slice(1))}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium ${scrolledTextMuted} transition-colors ${scrolledHoverBg}`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle className={`${scrolledTextMuted} ${scrolledHoverBg}`} />
          <Link
            to="/auth/login"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium ${scrolledTextMuted2} transition-colors ${scrolledHoverBg}`}
          >
            <LogIn className="size-4" />
            Log in
          </Link>
          <Link
            to="/auth/register"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-violet-700 shadow-lg transition-all duration-200 hover:bg-violet-50 hover:shadow-xl active:scale-[0.98]"
          >
            Get started
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className={`flex cursor-pointer items-center justify-center rounded-lg p-2 ${scrolledTextMuted2} transition-colors ${scrolledHoverBg} md:hidden`}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />

          {/* Drawer */}
          <div className="absolute top-full left-0 right-0 mx-4 mt-2 origin-top animate-in fade-in slide-in-from-top-2 duration-200 rounded-2xl border bg-background/95 p-4 shadow-2xl backdrop-blur-2xl md:hidden">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.href}
                  onClick={() => handleNavClick(link.href.slice(1))}
                  className="flex w-full cursor-pointer items-center rounded-xl px-4 py-3 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground"
                >
                  {link.label}
                </button>
              ))}
            </nav>

            <div className="my-3 border-t" />

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  navigate("/auth/login");
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent"
              >
                <LogIn className="size-4" />
                Log in
              </button>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  navigate("/auth/register");
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-all hover:opacity-90 active:scale-[0.98]"
              >
                Get started free
                <ArrowRight className="size-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between border-t pt-3">
              <span className="text-xs text-muted-foreground">Theme</span>
              <ThemeToggle />
            </div>
          </div>
        </>
      )}
    </header>
  );
}

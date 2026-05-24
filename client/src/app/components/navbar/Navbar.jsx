"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  HeartPulse,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [token, setToken] = useState("");

  const isChatbotRoute = pathname === "/chatbot";

  useEffect(() => {
    loadAuthUser();

    function handleStorageChange() {
      loadAuthUser();
    }

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  function loadAuthUser() {
    if (typeof window === "undefined") return;

    const storedToken = localStorage.getItem("healix_token") || "";
    const storedUser = localStorage.getItem("healix_user");

    setToken(storedToken);

    try {
      setAuthUser(storedUser ? JSON.parse(storedUser) : null);
    } catch {
      setAuthUser(null);
    }
  }

  const isLoggedIn = Boolean(token && authUser);

  const userInitials = useMemo(() => {
    const name = authUser?.name || authUser?.email || "User";

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [authUser]);

  function handleHealixNavigation() {
    if (isLoggedIn) {
      router.push("/chatbot");
      return;
    }

    router.push("/register");
  }

  function handleLogout() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("healix_token");
      localStorage.removeItem("healix_user");
    }

    setToken("");
    setAuthUser(null);
    setProfileOpen(false);
    setMobileMenuOpen(false);
    router.push("/login");
  }

  return (
    <header className="relative z-50 mx-auto flex max-w-[82rem] items-center justify-between px-4 py-5 sm:px-6 lg:px-7">
      <Link href="/" className="group flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20 transition group-hover:scale-105">
          <HeartPulse size={23} />
        </div>

        <div>
          <p className="text-lg font-black tracking-tight text-white">
            Healix
          </p>
          <p className="text-[11px] font-medium italic text-violet-100/60">
            AI student wellness assistant
          </p>
        </div>
      </Link>

      <nav className="hidden items-center gap-6 text-sm font-semibold text-violet-100/70 md:flex">
        <a href="/#how-it-works" className="transition hover:text-lime-200">
          How it works
        </a>

        <a href="/#features" className="transition hover:text-lime-200">
          Features
        </a>

        <button
          type="button"
          onClick={handleHealixNavigation}
          className={`transition ${
            isChatbotRoute
              ? "rounded-full bg-lime-300/10 px-3 py-1.5 font-black text-lime-200 ring-1 ring-lime-300/20"
              : "hover:text-lime-200"
          }`}
        >
          Healix
        </button>

        {!isLoggedIn && (
          <Link href="/login" className="transition hover:text-lime-200">
            Login
          </Link>
        )}
      </nav>

      <div className="hidden items-center gap-3 sm:flex">
        {!isChatbotRoute && (
          <button
            type="button"
            onClick={handleHealixNavigation}
            className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-white/[0.045] px-4 py-2.5 text-sm font-bold text-violet-50 shadow-lg shadow-black/20 backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-lime-300/40 hover:bg-white/[0.075]"
          >
            {isLoggedIn ? "Launch Healix" : "Start Healix"}
            <ArrowRight size={16} />
          </button>
        )}

        {isLoggedIn && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((previous) => !previous)}
              className="flex items-center gap-2 rounded-full border border-lime-300/20 bg-lime-300/10 py-1.5 pl-1.5 pr-3 text-sm font-bold text-lime-100 shadow-lg shadow-black/20 transition hover:border-lime-300/40 hover:bg-lime-300/15"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-300 text-xs font-black text-[#120824]">
                {userInitials}
              </span>

              <span className="max-w-28 truncate">
                {authUser?.name || "User"}
              </span>

              <ChevronDown
                size={15}
                className={`transition ${profileOpen ? "rotate-180" : ""}`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-[calc(100%+0.75rem)] w-72 overflow-hidden rounded-[1.5rem] border border-violet-400/20 bg-[#130b24]/95 shadow-2xl shadow-black/50 backdrop-blur-xl">
                <div className="border-b border-violet-400/15 bg-[#190d31]/90 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-300 text-sm font-black text-[#120824]">
                      {userInitials}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-white">
                        {authUser?.name || "Healix User"}
                      </p>

                      <p className="mt-0.5 truncate text-xs text-violet-100/60">
                        {authUser?.email}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-3">
                  {!isChatbotRoute && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        router.push("/chatbot");
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-bold text-violet-50 transition hover:bg-lime-300/10 hover:text-lime-200"
                    >
                      <UserRound size={17} />
                      Open Healix
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-bold text-rose-200 transition hover:bg-rose-400/10"
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setMobileMenuOpen(true)}
        className="flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-300/20 bg-white/[0.045] text-violet-50 transition hover:border-lime-300/40 hover:bg-white/[0.075] md:hidden"
        aria-label="Open menu"
      >
        <Menu size={21} />
      </button>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/70"
            aria-label="Close menu overlay"
          />

          <div className="absolute right-4 top-4 w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-[2rem] border border-violet-400/20 bg-[#130b24]/95 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-violet-400/15 bg-[#190d31]/90 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20">
                  <HeartPulse size={21} />
                </div>

                <div>
                  <p className="text-base font-black text-white">Healix</p>
                  <p className="text-[11px] italic text-violet-100/60">
                    Wellness assistant
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.05] text-violet-100/70 transition hover:bg-white/[0.08] hover:text-white"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            {isLoggedIn && (
              <div className="border-b border-violet-400/15 p-4">
                <div className="flex items-center gap-3 rounded-2xl border border-lime-300/20 bg-lime-300/10 p-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300 text-sm font-black text-[#120824]">
                    {userInitials}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-white">
                      {authUser?.name || "Healix User"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-violet-100/60">
                      {authUser?.email}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 p-4">
              <a
                href="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-2xl border border-violet-400/15 bg-white/[0.035] px-4 py-3 text-sm font-bold text-violet-50 transition hover:border-lime-300/30 hover:bg-lime-300/10 hover:text-lime-200"
              >
                How it works
              </a>

              <a
                href="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-2xl border border-violet-400/15 bg-white/[0.035] px-4 py-3 text-sm font-bold text-violet-50 transition hover:border-lime-300/30 hover:bg-lime-300/10 hover:text-lime-200"
              >
                Features
              </a>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleHealixNavigation();
                }}
                className={`block w-full rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${
                  isChatbotRoute
                    ? "border-lime-300/30 bg-lime-300/10 text-lime-200"
                    : "border-violet-400/15 bg-white/[0.035] text-violet-50 hover:border-lime-300/30 hover:bg-lime-300/10 hover:text-lime-200"
                }`}
              >
                Healix
              </button>

              {!isLoggedIn && (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-2xl border border-violet-400/15 bg-white/[0.035] px-4 py-3 text-sm font-bold text-violet-50 transition hover:border-lime-300/30 hover:bg-lime-300/10 hover:text-lime-200"
                >
                  Login
                </Link>
              )}

              {!isChatbotRoute && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleHealixNavigation();
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-5 py-3.5 text-sm font-black text-[#120824] shadow-xl shadow-lime-300/10 transition hover:from-lime-200 hover:to-orange-200"
                >
                  {isLoggedIn ? "Launch Healix" : "Start Healix"}
                  <ArrowRight size={17} />
                </button>
              )}

              {isLoggedIn && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-300/20 bg-rose-400/10 px-5 py-3.5 text-sm font-black text-rose-200 transition hover:bg-rose-400/15"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
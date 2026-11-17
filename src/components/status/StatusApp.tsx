"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LEGAL_MENU_LINKS, RoleShell } from "@/components/shell";
import type { MenuLink, NavItem } from "@/components/shell";
import PortalLogin from "@/components/auth/PortalLogin";
import { Button, SkeletonRegion, useSkeleton, Notice } from "@/components/ui";
import { checkSession, hasRoleSession } from "@/lib/api";
import { projectIdToEmail } from "@/lib/status";
import { isFreeAccount, MEMBER_MOCKS, memberApi, type MemberHome } from "./api";
import { loadPendingDeadlines, type PendingDeadlines } from "@/lib/deadlines";
import { MemberContext } from "./MemberContext";
import MatterSwitcher from "./MatterSwitcher";
import { IconCard, IconChat, IconDeadlines, IconHome, IconPerson } from "./navIcons";
import StatusRouteSkeleton from "./StatusSkeletons";
import { setDisplayTimeZone } from "./format";
import s from "./StatusApp.module.scss";

const MATTER_KEY = "ilp_status_matter";

export /** User menu: the member's data rights page, then the legal pages (the public legal footer is not shown inside the shell). */
const MEMBER_MENU_LINKS: MenuLink[] = [
  { href: "/status/activity", label: "Activity on your account" },
  { href: "/status/privacy", label: "Your data and privacy" },
  ...LEGAL_MENU_LINKS,
];

const CLIENT_NAV: NavItem[] = [
  { href: "/status", label: "Overview", icon: <IconHome />, match: "exact" },
  { href: "/status/deadlines", label: "Deadlines", icon: <IconDeadlines /> },
  { href: "/status/profile", label: "Profile", icon: <IconPerson /> },
  { href: "/status/money", label: "Money", icon: <IconCard /> },
  { href: "/status/messages", label: "Messages", icon: <IconChat /> },
];

/** DEADLINES: a free account (deadlines saved from the free check) has no Money or Messages yet. */
const FREE_NAV: NavItem[] = CLIENT_NAV.filter((n) => n.href !== "/status/money" && n.href !== "/status/messages");

// T6: each member screen opens with its own PageIntro (the page h1), so the
// shell shows no title above it. The matter switcher still shows there.

type Phase = "loading" | "signedOut" | "ready" | "error";

function readMatter(): string | null {
  try {
    return window.sessionStorage.getItem(MATTER_KEY);
  } catch {
    return null;
  }
}

/** Auth gate + client RoleShell + member data for every /status route. */
export default function StatusApp({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/status";
  const params = useSearchParams();
  const welcome = params?.get("welcome") === "1";
  const project = params?.get("project");

  const [phase, setPhase] = useState<Phase>("loading");
  const [home, setHome] = useState<MemberHome | null>(null);
  const [matterId, setMatterIdState] = useState<string | null>(null);
  // With a stored token, show the shell and the page skeleton straight away
  // (read after mount so server render and hydration agree).
  const [hasToken, setHasToken] = useState(false);
  // DEADLINES: deadlines just saved from the free check (sessionStorage, this tab only).
  const [pending, setPending] = useState<PendingDeadlines | null>(null);
  const boot = useSkeleton(phase === "loading" && hasToken);

  const load = useCallback(async () => {
    // AUTH: no member token, no /home call (demo mocks need none); 401 and 403 sign out.
    const res = await checkSession("client", () => memberApi.home(), { requireToken: !MEMBER_MOCKS });
    if (res.state !== "ready" || !res.me) {
      setPhase(res.state === "error" ? "error" : "signedOut");
      return;
    }
    const h = res.me;
    // Times on every member page follow the member's own time zone.
    setDisplayTimeZone(h.profile?.timezone);
    setHome(h);
    setPhase("ready");
    setMatterIdState((cur) => {
      const want = cur ?? readMatter();
      if (want && h.matters.some((m) => m.id === want)) return want;
      return h.matters.find((m) => !m.closedAt)?.id ?? h.matters[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    setHasToken(hasRoleSession("client"));
    setPending(loadPendingDeadlines());
    void load();
  }, [load]);

  const setMatterId = useCallback((id: string) => {
    setMatterIdState(id);
    try {
      window.sessionStorage.setItem(MATTER_KEY, id);
    } catch {
      // per-tab convenience only
    }
  }, []);

  const value = useMemo(() => {
    if (!home) return null;
    return {
      home,
      refresh: load,
      matterId,
      setMatterId,
      matter: home.matters.find((m) => m.id === matterId) ?? null,
      welcome,
    };
  }, [home, load, matterId, setMatterId, welcome]);

  const shell = (ctx: typeof value, body: ReactNode) => {
    // Matter-scoped screens only: Overview and booking.
    const showSwitcher = !!ctx && ctx.home.matters.length > 1 && (pathname === "/status" || pathname.startsWith("/status/book"));
    return (
      <MemberContext.Provider value={ctx}>
        <RoleShell
          role="client"
          nav={ctx && isFreeAccount(ctx.home) ? FREE_NAV : CLIENT_NAV}
          actions={showSwitcher ? <MatterSwitcher /> : undefined}
          user={ctx ? { name: ctx.home.member.name, email: ctx.home.member.email ?? "", title: isFreeAccount(ctx.home) ? "Free ILP account" : "ILP member" } : null}
          onLogout={() => {
            void memberApi.logout().then(() => {
              setHome(null);
              setPhase("signedOut");
              router.replace("/status");
            });
          }}
          menuLinks={MEMBER_MENU_LINKS}
          showCountry={false}
          bell={null}
          homeHref="/status"
        >
          <div className={s.root}>{body}</div>
        </RoleShell>
      </MemberContext.Provider>
    );
  };

  if (phase === "loading") {
    if (hasToken) {
      return shell(
        null,
        <SkeletonRegion label="Opening your ILP home" visible={boot.skeletonVisible}>
          <StatusRouteSkeleton pathname={pathname} />
        </SkeletonRegion>,
      );
    }
    return (
      <div className={s.center}>
        <p className={s.sr} role="status">
          Opening your ILP home…
        </p>
      </div>
    );
  }

  if (phase === "signedOut" && pending) {
    // DEADLINES: straight from the free check. The code is already on its way (POST /api/leads/claim).
    const n = pending.count;
    return (
      <PortalLogin
        role="client"
        initialEmail={pending.email}
        initialStep="code"
        lead={
          <Notice tone="success" title={`Your ${n} ${n === 1 ? "deadline is" : "deadlines are"} saved`}>
            We sent a sign-in code to {pending.email}. Type it below to open your deadlines and set a date for each one. The code can take a minute to arrive; check your spam folder too.
          </Notice>
        }
        title="Sign in to set your deadlines"
        onSuccess={() => {
          setHasToken(true);
          setPhase("loading");
          if (!pathname.startsWith("/status/deadlines")) router.replace("/status/deadlines");
          void load();
        }}
      />
    );
  }

  if (phase === "signedOut") {
    const next = params?.get("next");
    return (
      <PortalLogin
        role="client"
        initialEmail={project ? projectIdToEmail(project) : undefined}
        // T3: straight after joining, the code is sent at once to the email the member joined with.
        autoSend={welcome && !!project}
        lead={
          welcome && project ? (
            <Notice tone="info" title="Check your email for a sign-in code">
              A 6-digit code is on its way to {projectIdToEmail(project)}. Type it below to open your ILP home, where your first step is to book your first call. The code can take a minute to arrive; check your spam folder too.
            </Notice>
          ) : undefined
        }
        title={welcome || project ? "Sign in to open your new membership" : undefined}
        sub={
          welcome && project
            ? "Your membership is active. You already had an ILP account with this email, so you sign in with a code."
            : welcome || project
            ? "Your payment went through. Enter your email to get a sign-in code, and your membership opens with your first steps ready."
            : undefined
        }
        onSuccess={() => {
          setHasToken(true);
          setPhase("loading");
          if (next && next.startsWith("/status")) router.replace(next);
          void load();
        }}
      />
    );
  }

  if (phase === "error" || !value) {
    return (
      <div className={s.center}>
        <Notice
          tone="danger"
          headingLevel={1}
          title="We could not open your home right now"
          actions={<Button onClick={() => { setPhase("loading"); void load(); }}>Try again</Button>}
          fix={{
            summary: "Your membership, profile and documents are safe.",
            steps: [
              "Wait a minute, then press Try again.",
              "Check that you are connected to the internet: open any other website.",
              "If it keeps happening, email your ILP team. You cannot use Messages until your home opens.",
            ],
          }}
        >
          This is on our side, not something you did.
        </Notice>
      </div>
    );
  }

  return shell(value, children);
}

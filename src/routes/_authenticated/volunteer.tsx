import { createFileRoute, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Home, BookOpen, Megaphone, User } from "lucide-react";
import { AssistantProvider } from "@/components/app/assistant-store";
import { announcementsQuery } from "@/lib/queries";
import { meQuery, useMe } from "@/lib/me";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/volunteer")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (!me) throw redirect({ to: "/" });
    if (me.mustChangePassword) throw redirect({ to: "/change-password" });
    if (me.role !== "volunteer") throw redirect({ to: "/coordinator" });
  },
  component: VolunteerLayout,
});

const tabs = [
  { to: "/volunteer", label: "Home", icon: Home, exact: true },
  { to: "/volunteer/tarl", label: "TaRL", icon: BookOpen, exact: false },
  { to: "/volunteer/inbox", label: "Inbox", icon: Megaphone, exact: false },
  { to: "/volunteer/profile", label: "Profile", icon: User, exact: false },
] as const;

function VolunteerLayout() {
  const me = useMe();
  const { pathname } = useLocation();
  const { data } = useQuery(announcementsQuery(me.id));
  const unread = (data ?? []).filter((a) => !a.isRead).length;
  const hideNav = pathname.startsWith("/volunteer/assistant");

  return (
    <AssistantProvider>
      <div className={cn(!hideNav && "pb-20")}>
        <Outlet />
      </div>
      {!hideNav && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-background">
          <ul className="mx-auto grid max-w-md grid-cols-4">
            {tabs.map((t) => (
              <li key={t.to}>
                <Link
                  to={t.to}
                  activeOptions={{ exact: t.exact }}
                  className="relative flex flex-col items-center gap-0.5 py-2.5 text-xs font-semibold text-muted-foreground data-[status=active]:text-primary"
                >
                  <span className="relative">
                    <t.icon className="size-6" />
                    {t.label === "Inbox" && unread > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                        {unread}
                      </span>
                    )}
                  </span>
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </AssistantProvider>
  );
}

import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { isStaffRole } from "@/lib/domain";
import { meQuery } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/coordinator")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (!me) throw redirect({ to: "/" });
    if (me.mustChangePassword) throw redirect({ to: "/change-password" });
    if (!isStaffRole(me.role)) throw redirect({ to: "/volunteer" });
  },
  component: () => <Outlet />,
});

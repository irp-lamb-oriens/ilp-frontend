import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StaffFrame } from "@/components/dashboard/staff/StaffSession";
import { renderPerRequest } from "@/lib/csp/renderPerRequest";

export const metadata: Metadata = {
  title: "ILP staff",
  robots: { index: false, follow: false },
};

/** Every /dashboard route shares one session check and one staff shell. */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await renderPerRequest();
  return <StaffFrame>{children}</StaffFrame>;
}

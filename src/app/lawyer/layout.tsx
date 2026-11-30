import type { Metadata } from "next";
import type { ReactNode } from "react";
import LawyerGate from "@/components/lawyer/LawyerGate";
import { renderPerRequest } from "@/lib/csp/renderPerRequest";

export const metadata: Metadata = {
  title: "Lawyer | ILP",
  robots: { index: false, follow: false },
};

export default async function LawyerLayout({ children }: { children: ReactNode }) {
  await renderPerRequest();
  return <LawyerGate>{children}</LawyerGate>;
}

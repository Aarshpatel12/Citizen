
"use client";

import CitizenPortalLayout from "@/components/shared/citizen-portal-layout";

export default function GrievanceLayout({ children }: { children: React.ReactNode }) {
  // This layout wraps all /grievance/* routes with the same shared portal layout
  // as the /citizen/* routes, ensuring a consistent UI.
  return <CitizenPortalLayout>{children}</CitizenPortalLayout>;
}

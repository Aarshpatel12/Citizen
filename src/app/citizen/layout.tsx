
"use client";

import CitizenPortalLayout from "@/components/shared/citizen-portal-layout";

export default function Layout({ children }: { children: React.ReactNode }) {
  // This layout now wraps all /citizen/* routes with the shared portal layout.
  return <CitizenPortalLayout>{children}</CitizenPortalLayout>;
}

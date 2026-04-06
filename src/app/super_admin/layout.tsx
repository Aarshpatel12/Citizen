
"use client";

import SuperAdminPortalLayout from "@/components/shared/super-admin-portal-layout";

export default function Layout({ children }: { children: React.ReactNode }) {
  // This layout wraps all /super_admin/* routes with the shared portal layout.
  return <SuperAdminPortalLayout>{children}</SuperAdminPortalLayout>;
}

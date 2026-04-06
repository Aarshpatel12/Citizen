
"use client";

import DepartmentPortalLayout from "@/components/shared/department-portal-layout";

export default function Layout({ children }: { children: React.ReactNode }) {
  // This layout wraps all /department/* routes with the shared portal layout.
  return <DepartmentPortalLayout>{children}</DepartmentPortalLayout>;
}

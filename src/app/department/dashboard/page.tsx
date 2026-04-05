"use client";

import { Header } from "@/components/shared/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DepartmentDashboard() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
          <h1 className="font-headline text-3xl font-semibold">Department Dashboard</h1>
           <p className="text-muted-foreground">
            Manage grievances assigned to your department.
          </p>
        </div>
        <div className="mx-auto grid w-full max-w-6xl items-start gap-6 mt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Assigned Grievances</CardTitle>
                    <CardDescription>Complaints that require your department's attention.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card">
                        <h3 className="text-lg font-semibold text-muted-foreground">Grievance Management Panel Under Construction</h3>
                        <p className="text-sm text-muted-foreground mt-2">Functionality to view and update grievances will be available here.</p>
                    </div>
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}

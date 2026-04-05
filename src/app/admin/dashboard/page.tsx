"use client";

import { Header } from "@/components/shared/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminDashboard() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
          <h1 className="font-headline text-3xl font-semibold">Admin Dashboard</h1>
           <p className="text-muted-foreground">
            Oversee and manage the entire platform.
          </p>
        </div>
        <div className="mx-auto grid w-full max-w-6xl items-start gap-6 mt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Platform Overview</CardTitle>
                    <CardDescription>Key metrics and system status.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card">
                        <h3 className="text-lg font-semibold text-muted-foreground">Analytics Dashboard Under Construction</h3>
                        <p className="text-sm text-muted-foreground mt-2">Check back later for platform-wide insights.</p>
                    </div>
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}

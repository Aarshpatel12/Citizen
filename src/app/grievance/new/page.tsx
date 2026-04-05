"use client";

import { Header } from "@/components/shared/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewGrievancePage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
        <div className="mx-auto grid w-full max-w-3xl gap-2 py-10">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Lodge a New Complaint</CardTitle>
              <CardDescription>
                Please fill out the form below to submit your grievance. This feature is under construction.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card">
                  <p className="text-muted-foreground">Grievance submission form will be available here soon.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
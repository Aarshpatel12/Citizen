"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

import { Header } from "@/components/shared/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export default function DepartmentDashboard() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "authenticated" | "unauthenticated">("loading");
  const [loadingMessage, setLoadingMessage] = useState("Verifying your login status...");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setLoadingMessage("Login verified. Fetching your profile...");
        try {
            const docRef = doc(db, "users", user.uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists() && docSnap.data().role === "department") {
              setLoadingMessage("Permissions confirmed. Loading dashboard...");
              setStatus("authenticated");
            } else {
              const role = docSnap.exists() ? docSnap.data().role : 'none';
              setLoadingMessage(`Incorrect role (${role}). Redirecting to appropriate dashboard...`);
              const redirectUrl = docSnap.exists() ? `/${role}/dashboard` : "/login";
              router.replace(redirectUrl);
            }
        } catch(e) {
            console.error("Error fetching user profile:", e);
            setLoadingMessage("Error fetching profile. Redirecting to login...");
            router.replace("/login");
        }
      } else {
        setLoadingMessage("No active login session. Redirecting to login page...");
        setStatus("unauthenticated");
        router.replace("/login");
      }
    });

    return () => unsubscribe();
  }, [router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Loading Department Dashboard</h1>
        <p className="text-sm text-muted-foreground max-w-sm">{loadingMessage}</p>
      </div>
    );
  }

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

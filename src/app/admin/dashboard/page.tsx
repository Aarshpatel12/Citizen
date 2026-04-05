"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

import { Header } from "@/components/shared/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboard() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log("[Admin Dashboard] Setting up onAuthStateChanged listener.");
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log("[Admin Dashboard] onAuthStateChanged triggered.");
      if (user) {
        console.log("[Admin Dashboard] User detected. UID:", user.uid);
        try {
            console.log("[Admin Dashboard] Fetching user profile from Firestore.");
            const docRef = doc(db, "users", user.uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists() && docSnap.data().role === "admin") {
                console.log("[Admin Dashboard] User is an admin. Loading dashboard.");
                setIsLoading(false);
            } else {
                const role = docSnap.exists() ? docSnap.data().role : 'none';
                const redirectUrl = docSnap.exists() ? `/${role}/dashboard` : "/login";
                console.warn(`[Admin Dashboard] Role mismatch or no profile. Role: '${role}'. Redirecting to ${redirectUrl}`);
                router.push(redirectUrl);
            }
        } catch(e) {
            console.error("[Admin Dashboard] Error fetching user profile:", e);
            router.push("/login");
        }
      } else {
        console.log("[Admin Dashboard] No user detected. Redirecting to login.");
        router.push("/login");
      }
    });

    return () => {
        console.log("[Admin Dashboard] Cleaning up onAuthStateChanged listener.");
        unsubscribe();
    }
  }, [router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <Header />
        <main className="flex-1 p-10">
          <div className="mx-auto max-w-6xl space-y-4">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-6 w-96" />
            <div className="mt-6">
              <Skeleton className="h-96 w-full" />
            </div>
          </div>
        </main>
      </div>
    );
  }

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

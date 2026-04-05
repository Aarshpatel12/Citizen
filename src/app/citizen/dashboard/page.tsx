"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";

// UI Components
import { Header } from "@/components/shared/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusCircle } from "lucide-react";
import Link from "next/link";

interface UserProfile {
  fullName: string;
  email: string;
  district: string;
  role: string;
}

export default function CitizenDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<"loading" | "authenticated" | "unauthenticated">("loading");

  useEffect(() => {
    console.log("[Citizen Dashboard] Setting up onAuthStateChanged listener.");
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      console.log("[Citizen Dashboard] onAuthStateChanged triggered.");
      if (firebaseUser) {
        console.log("[Citizen Dashboard] User detected. UID:", firebaseUser.uid);
        try {
          console.log("[Citizen Dashboard] Fetching user profile from Firestore.");
          const docRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
             console.log("[Citizen Dashboard] User profile found:", data);
            
            if (data.role !== "citizen") {
              const redirectUrl = `/${data.role}/dashboard`;
              console.warn(`[Citizen Dashboard] Role mismatch. Expected 'citizen', found '${data.role}'. Redirecting to ${redirectUrl}`);
              router.replace(redirectUrl);
              return;
            }

            console.log("[Citizen Dashboard] User is a citizen. Setting profile and status.");
            setUserProfile(data);
            setStatus("authenticated");
          } else {
            console.error("[Citizen Dashboard] Firestore document not found for user. Redirecting to login.");
            toast({ variant: "destructive", title: "Error", description: "Profile not found." });
            router.replace("/login");
          }
        } catch (error) {
          console.error("[Citizen Dashboard] Firestore Error during profile fetch:", error);
          setStatus("unauthenticated");
          router.replace("/login");
        }
      } else {
        console.log("[Citizen Dashboard] No user detected. Redirecting to login.");
        setStatus("unauthenticated");
        router.replace("/login");
      }
    });

    return () => {
      console.log("[Citizen Dashboard] Cleaning up onAuthStateChanged listener.");
      unsubscribe();
    }
  }, [router, toast]);

  // Handle Loading State
  if (status === "loading") {
    return <DashboardSkeleton />;
  }

  // Final Guard (should technically be covered by status)
  if (!userProfile) return null;

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-4 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">My Dashboard</h1>
              <p className="text-muted-foreground mt-1">Welcome back, {userProfile.fullName}</p>
            </div>
            <Button asChild size="lg">
              <Link href="/grievance/new">
                <PlusCircle className="mr-2 h-4 w-4" /> Lodge New Complaint
              </Link>
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Recent Grievances</CardTitle>
                <CardDescription>Track the status of your active complaints.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-[300px] items-center justify-center rounded-md border border-dashed">
                   <div className="text-center">
                      <p className="text-sm font-medium text-muted-foreground">No complaints filed yet.</p>
                      <Button variant="link" asChild className="mt-2">
                        <Link href="/grievance/new">Submit your first one</Link>
                      </Button>
                   </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Profile Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Full Name</label>
                  <p className="text-sm font-medium">{userProfile.fullName}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">District</label>
                  <p className="text-sm font-medium">{userProfile.district}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Email</label>
                  <p className="text-sm font-medium text-primary">{userProfile.email}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-10 space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <Skeleton className="h-[400px] md:col-span-2" />
        <Skeleton className="h-[400px]" />
      </div>
    </div>
  );
}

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
import { Loader2, PlusCircle } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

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
  const [loadingMessage, setLoadingMessage] = useState("Verifying your login status...");


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (firebaseUser) {
        setLoadingMessage("Login verified. Fetching your profile...");
        try {
          const docRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            setLoadingMessage("Profile found. Checking permissions...");
            const data = docSnap.data() as UserProfile;
            
            if (data.role !== "citizen") {
              setLoadingMessage(`Incorrect role (${data.role}). Redirecting to appropriate dashboard...`);
              const redirectUrl = `/${data.role}/dashboard`;
              router.replace(redirectUrl);
              return;
            }
            
            setLoadingMessage("Success! Loading dashboard...");
            setUserProfile(data);
            setStatus("authenticated");
          } else {
            setLoadingMessage("Your profile could not be found in our database. Logging out.");
            toast({ variant: "destructive", title: "Profile Not Found", description: "Please contact support if this issue persists." });
            await auth.signOut();
            router.replace("/login");
          }
        } catch (error) {
          console.error("Firestore Error during profile fetch:", error);
          setLoadingMessage("An error occurred while fetching your profile. Redirecting to login...");
          toast({ variant: "destructive", title: "Error", description: "Could not fetch your profile." });
          router.replace("/login");
        }
      } else {
        setLoadingMessage("No active login session. Redirecting to login page...");
        setStatus("unauthenticated");
        router.replace("/login");
      }
    });

    return () => unsubscribe();
  }, [router, toast]);

  if (status === "loading") {
     return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Securing Your Session</h1>
        <p className="text-sm text-muted-foreground max-w-sm">{loadingMessage}</p>
      </div>
    );
  }
  
  if (status === "unauthenticated" || !userProfile) {
    // This state is temporary while redirecting.
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Redirecting...</h1>
        <p className="text-sm text-muted-foreground max-w-sm">{loadingMessage}</p>
      </div>
    );
  }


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

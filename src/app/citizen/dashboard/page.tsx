
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";

import { Header } from "@/components/shared/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, PlusCircle } from "lucide-react";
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

  const [authInitialized, setAuthInitialized] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] = useState<"loading" | "loaded" | "error" | "role-mismatch">("loading");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthInitialized(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authInitialized) return;

    if (firebaseUser) {
      setProfileStatus("loading");
      getDoc(doc(db, "users", firebaseUser.uid))
        .then((docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data() as UserProfile;
            if (userData.role === "citizen") {
              setUserProfile(userData);
              setProfileStatus("loaded");
            } else {
              setProfileStatus("role-mismatch");
              router.replace(`/${userData.role}/dashboard`);
            }
          } else {
            setProfileStatus("error");
            toast({ variant: "destructive", title: "Profile Data Missing" });
            auth.signOut();
          }
        })
        .catch((err) => {
          console.error("Firestore error:", err);
          setProfileStatus("error");
          toast({ variant: "destructive", title: "Error fetching profile" });
          auth.signOut();
        });
    } else {
      router.replace("/login");
    }
  }, [authInitialized, firebaseUser, router, toast]);

  if (!authInitialized || (firebaseUser && profileStatus === "loading")) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Loading Your Dashboard</h1>
        <p className="text-sm text-muted-foreground max-w-sm">Securing your session and fetching data...</p>
      </div>
    );
  }

  if (profileStatus === "loaded" && userProfile) {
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

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <h1 className="text-xl font-semibold">Redirecting...</h1>
    </div>
  );
}

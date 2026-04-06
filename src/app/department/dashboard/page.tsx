
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";

import { Header } from "@/components/shared/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface UserProfile {
  role: string;
}

export default function DepartmentDashboard() {
  const router = useRouter();
  const { toast } = useToast();

  const [authInitialized, setAuthInitialized] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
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
            if (userData.role === "dept_admin") {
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
        <h1 className="text-xl font-semibold">Loading Dept. Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground max-w-sm">Verifying credentials and fetching data...</p>
      </div>
    );
  }

  if (profileStatus === "loaded") {
    return (
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <Header />
        <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
          <div className="mx-auto grid w-full max-w-6xl gap-2">
            <h1 className="font-headline text-3xl font-semibold">Dept. Admin Dashboard</h1>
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

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <h1 className="text-xl font-semibold">Redirecting...</h1>
    </div>
  );
}

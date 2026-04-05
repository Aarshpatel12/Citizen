
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

import { Header } from "@/components/shared/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, PlusCircle, LayoutDashboard } from "lucide-react";
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { LogoOfIndia } from "@/components/icons/logo-of-india";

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
        <p className="text-sm text-muted-foreground max-w-sm">Verifying your login status and fetching your profile...</p>
      </div>
    );
  }
  
  if (profileStatus === "role-mismatch") {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Role mismatch detected</h1>
        <p className="text-sm text-muted-foreground max-w-sm">Redirecting you to the correct dashboard...</p>
      </div>
    );
  }

  if (profileStatus === "error") {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-destructive" />
        <h1 className="text-xl font-semibold text-destructive">Error</h1>
        <p className="text-sm text-muted-foreground max-w-sm">There was a problem loading your profile. Please try logging in again.</p>
      </div>
    );
  }


  if (profileStatus === "loaded" && userProfile) {
    return (
      <SidebarProvider>
        <div className="min-h-screen w-full">
          <Sidebar>
            <SidebarHeader>
              <div className="flex h-20 items-center justify-center p-2">
                <Link href="/" className="flex items-center gap-2 font-bold text-lg">
                  <LogoOfIndia className="h-8 w-8 text-primary" />
                  <span className="group-data-[collapsible=icon]:hidden">CivicConnect</span>
                </Link>
              </div>
            </SidebarHeader>
            <SidebarContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive tooltip="Dashboard">
                    <Link href="/citizen/dashboard">
                      <LayoutDashboard />
                      <span className="group-data-[collapsible=icon]:hidden">Dashboard</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Lodge New Complaint">
                    <Link href="/grievance/new">
                      <PlusCircle />
                      <span className="group-data-[collapsible=icon]:hidden">Lodge New Complaint</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarContent>
          </Sidebar>
          <SidebarInset>
            <Header>
              <SidebarTrigger />
            </Header>
            <main className="p-4 sm:p-10 bg-muted/40 min-h-[calc(100vh-5rem)]">
              <div className="mx-auto max-w-6xl space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">My Dashboard</h1>
                    <p className="text-muted-foreground mt-1">Welcome back, {userProfile.fullName}</p>
                  </div>
                  <Button asChild size="lg" className="hidden sm:inline-flex">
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
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <h1 className="text-xl font-semibold">Redirecting...</h1>
      <p className="text-sm text-muted-foreground max-w-sm">Please wait.</p>
    </div>
  );
}

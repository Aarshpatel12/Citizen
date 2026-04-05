"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface UserProfile {
  fullName: string;
  email: string;
  district: string;
  role: string;
}

export default function CitizenDashboardPage() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // A listener for auth state changes
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // If a user is logged in, fetch their profile from Firestore
        getDoc(doc(db, "users", user.uid)).then((docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          }
          setIsLoading(false);
        });
      } else {
        // If no user is logged in, stop loading
        setIsLoading(false);
      }
    });
    // Clean up the listener on component unmount
    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
           <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-11 w-48 hidden sm:block" />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Recent Grievances</CardTitle>
              <CardDescription>Track the status of your active complaints.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-[300px] items-center justify-center rounded-md border border-dashed">
                <p className="text-sm font-medium text-muted-foreground">Loading complaints...</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Profile Info</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2"><Skeleton className="h-3 w-16" /><Skeleton className="h-5 w-32" /></div>
              <div className="space-y-2"><Skeleton className="h-3 w-12" /><Skeleton className="h-5 w-24" /></div>
              <div className="space-y-2"><Skeleton className="h-3 w-10" /><Skeleton className="h-5 w-40" /></div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">My Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {userProfile?.fullName}</p>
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

        {userProfile && (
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
        )}
      </div>
    </div>
  );
}

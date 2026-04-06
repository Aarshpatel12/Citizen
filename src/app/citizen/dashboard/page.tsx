"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CitizenComplaintsTable } from "@/components/shared/citizen-complaints-table";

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
          <div className="md:col-span-3">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <Skeleton className="h-10 w-64" />
                    <Skeleton className="h-10 w-32" />
                  </div>
                   <Skeleton className="h-48 w-full" />
                </div>
              </CardContent>
            </Card>
          </div>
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

       <CitizenComplaintsTable />
    </div>
  );
}

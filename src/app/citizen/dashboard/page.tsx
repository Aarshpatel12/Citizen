"use client";

import { Header } from "@/components/shared/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from "@/lib/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const docRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
            if (data.role && data.role !== "citizen") {
              router.push(`/${data.role}/dashboard`);
              return;
            }
            setUserProfile(data);
          } else {
            toast({
              variant: "destructive",
              title: "Profile Not Found",
              description: "Your profile is missing. Please register again.",
            });
            await auth.signOut(); 
            router.push("/login");
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          toast({
            variant: "destructive",
            title: "Error",
            description: "Could not fetch your profile.",
          });
          router.push("/login");
        } finally {
          setIsLoading(false);
        }
      } else {
        router.push("/login");
      }
    });

    return () => unsubscribe();
  }, [router, toast]);


  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (!userProfile) {
    // This can happen briefly or if the profile fetch failed and we are about to redirect.
    return <DashboardSkeleton />;
  }


  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
          <div className="flex items-center justify-between">
            <h1 className="font-headline text-3xl font-semibold">My Dashboard</h1>
            <Button asChild size="lg" className="shadow-md">
              <Link href="/grievance/new">
                <PlusCircle className="mr-2 h-4 w-4" /> Lodge New Complaint
              </Link>
            </Button>
          </div>
          <p className="text-muted-foreground">Welcome back, {userProfile?.fullName}</p>
        </div>

        <div className="mx-auto grid w-full max-w-6xl items-start gap-6 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_350px] mt-6">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>My Grievances</CardTitle>
                <CardDescription>Status of your submitted complaints.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-20 border-2 border-dashed rounded-lg">
                  <h3 className="text-lg font-semibold text-muted-foreground">No Grievances Found</h3>
                  <p className="text-sm text-muted-foreground mt-2">Submit your first complaint to see it here.</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>My Profile</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-3">
                <div className="font-medium">{userProfile?.fullName}</div>
                <div className="text-muted-foreground">{userProfile?.email}</div>
                <div className="text-muted-foreground">District: {userProfile?.district}</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

// Separate component for clarity
function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-11 w-48" />
          </div>
           <Skeleton className="h-6 w-80" />
          <div className="grid md:grid-cols-[1fr_350px] gap-6 mt-6">
            <Skeleton className="h-[400px] w-full" />
            <Skeleton className="h-[200px] w-full" />
          </div>
        </div>
      </main>
    </div>
  );
}

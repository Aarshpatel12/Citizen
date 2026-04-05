"use client";

import { Header } from "@/components/shared/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from "@/lib/firebase/client";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface UserProfile {
  fullName: string;
  email: string;
  district: string;
}

export default function CitizenDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        try {
          const docRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            toast({
              variant: "destructive",
              title: "Error",
              description: "User profile not found.",
            });
          }
        } catch (error) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to fetch user data.",
          });
        }
      } else {
        router.push("/login");
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router, toast]);


  if (isLoading) {
    return (
       <div className="flex min-h-screen w-full flex-col">
        <Header />
        <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
          <div className="mx-auto grid w-full max-w-6xl gap-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-5 w-72 mt-1" />
          </div>
          <div className="mx-auto grid w-full max-w-6xl items-start gap-6 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_350px] mt-6">
              <div className="grid gap-6">
                <Card>
                  <CardHeader>
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-4 w-64 mt-1" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-32 w-full" />
                  </CardContent>
                </Card>
              </div>
              <div className="grid gap-6">
                 <Card>
                    <CardHeader>
                      <Skeleton className="h-6 w-24" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                       <Skeleton className="h-4 w-full" />
                       <Skeleton className="h-4 w-full" />
                       <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                  </Card>
              </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Header />
      <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-10">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
          <div className="flex items-center justify-between">
            <h1 className="font-headline text-3xl font-semibold">My Dashboard</h1>
            <Button asChild size="lg" className="shadow-md hover:shadow-lg transition-shadow">
              <Link href="/grievance/new">
                <PlusCircle className="mr-2 h-4 w-4" /> Lodge New Complaint
              </Link>
            </Button>
          </div>
          <p className="text-muted-foreground">
            View your submitted grievances and track their status.
          </p>
        </div>
        <div className="mx-auto grid w-full max-w-6xl items-start gap-6 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_350px] mt-6">
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>My Grievances</CardTitle>
                        <CardDescription>A list of all your submitted complaints.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card">
                            <h3 className="text-lg font-semibold text-muted-foreground">No Grievances Found</h3>
                            <p className="text-sm text-muted-foreground mt-2">You have not submitted any grievances yet.</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>My Profile</CardTitle>
                        <CardDescription>Your registered information</CardDescription>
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
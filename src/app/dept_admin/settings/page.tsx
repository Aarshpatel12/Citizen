
"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { onAuthStateChanged, User, updateProfile } from "firebase/auth";
import { doc, getDoc, updateDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { getStorage, ref as storageRef, uploadString, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase/client";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Save, Upload, User as UserIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

// Define the schema for the profile form
const profileFormSchema = z.object({
  fullName: z.string().min(3, "Full name must be at least 3 characters."),
  photo: z.string().optional(), // For the data URL of the new photo
});

// Define a more complete user profile type
interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: string;
  photoURL?: string;
  employeeId?: string;
  assignedDepartment?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export default function DepartmentSettingsPage() {
  const { toast } = useToast();
  const router = useRouter();
  
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [pageState, setPageState] = useState<"loading" | "ready">("loading");
  const [isSubmitting, startSubmitting] = useTransition();
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      photo: undefined,
    },
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setFirebaseUser(user);
        setPhotoPreview(user.photoURL || null);
        
        getDoc(doc(db, "users", user.uid)).then(docSnap => {
            if (docSnap.exists()) {
                const data = docSnap.data() as UserProfile;
                if (data.role !== 'dept_admin') {
                    router.replace('/login');
                    return;
                }
                setUserProfile(data);
                form.reset({
                    fullName: data.fullName || "",
                });
            }
            setPageState("ready");
        }).catch(err => {
            console.error("Failed to fetch user profile", err);
            setPageState("ready");
            toast({ variant: "destructive", title: "Could not load profile." });
        });
      } else {
        router.replace('/login');
      }
    });
    return () => unsubscribe();
  }, [router, form, toast]);

  const handlePhotoUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const result = loadEvent.target?.result as string;
        form.setValue("photo", result, { shouldValidate: true });
        setPhotoPreview(result);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'DA';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  async function onSubmit(values: z.infer<typeof profileFormSchema>) {
    startSubmitting(async () => {
      const user = auth.currentUser;
      if (!user) {
        toast({ variant: "destructive", title: "Not Authenticated", description: "You must be logged in to save." });
        return;
      }

      try {
        let newPhotoURL = user.photoURL;

        if (values.photo && values.photo.startsWith('data:image')) {
          const photoStorageRef = storageRef(storage, `profile-pictures/${user.uid}/profile.jpg`);
          await uploadString(photoStorageRef, values.photo, 'data_url');
          newPhotoURL = await getDownloadURL(photoStorageRef);
        }

        await updateProfile(user, {
          displayName: values.fullName,
          photoURL: newPhotoURL,
        });

        const dataToUpdate = {
          fullName: values.fullName,
          photoURL: newPhotoURL || null,
          updatedAt: serverTimestamp(),
        };

        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, dataToUpdate);
        
        toast({
          title: "Profile Updated",
          description: "Your information has been successfully saved.",
        });

      } catch (error: any) {
        console.error("Error updating profile:", error);
        toast({
          variant: "destructive",
          title: "Update Failed",
          description: error.message || "An error occurred. Please try again.",
        });
      }
    });
  }

  if (pageState === "loading") {
    return (
       <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-1">
             <CardHeader>
                <Skeleton className="h-6 w-32"/>
                <Skeleton className="h-4 w-48"/>
             </CardHeader>
             <CardContent className="flex flex-col items-center gap-6">
                <Skeleton className="h-32 w-32 rounded-full" />
                <Skeleton className="h-10 w-40" />
             </CardContent>
          </Card>
          <div className="md:col-span-2">
            <Card>
              <CardHeader><Skeleton className="h-6 w-40"/></CardHeader>
              <CardContent className="space-y-6">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
               <CardFooter>
                  <Skeleton className="h-11 w-32" />
               </CardFooter>
            </Card>
          </div>
       </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid gap-6 md:grid-cols-3">
          
          <div className="md:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Picture</CardTitle>
                <CardDescription>Update your avatar.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-6">
                 <Avatar className="h-32 w-32 border-4 border-background ring-2 ring-primary">
                    <AvatarImage src={photoPreview || undefined} alt={userProfile?.fullName} />
                    <AvatarFallback className="text-4xl">
                        {userProfile ? getInitials(userProfile.fullName) : <UserIcon />}
                    </AvatarFallback>
                </Avatar>
                <Input 
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleFileChange}
                />
                <Button type="button" variant="outline" onClick={handlePhotoUploadClick}>
                    <Upload className="mr-2 h-4 w-4" /> Change Picture
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Department Admin Profile</CardTitle>
                <CardDescription>Manage your personal and account details.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                 <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <Input {...field} />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <Input value={userProfile?.email || ""} disabled />
                </FormItem>
                 <FormItem>
                  <FormLabel>Employee ID</FormLabel>
                  <Input value={userProfile?.employeeId || "N/A"} disabled />
                </FormItem>
                 <FormItem>
                  <FormLabel>Assigned Department</FormLabel>
                  <div>
                    <Badge variant="secondary" className="text-sm">{userProfile?.assignedDepartment}</Badge>
                  </div>
                </FormItem>
              </CardContent>
               <CardFooter className="border-t px-6 py-4">
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="mr-2 h-4 w-4" />
                        )}
                        Save Changes
                    </Button>
                </CardFooter>
            </Card>
          </div>

        </div>
      </form>
    </Form>
  );
}

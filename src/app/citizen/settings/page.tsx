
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
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Save, Upload, User as UserIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

// Define the schema for the profile form
const profileFormSchema = z.object({
  fullName: z.string().min(3, "Full name must be at least 3 characters."),
  fatherOrHusbandName: z.string().optional(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  mobile: z.string().regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number."),
  address: z.string().min(10, "Address must be at least 10 characters."),
  district: z.string({ required_error: "Please select a district." }),
  photo: z.string().optional(), // For the data URL of the new photo
});

// Define a more complete user profile type
interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  district: string;
  address: string;
  role: string;
  photoURL?: string;
  gender?: 'Male' | 'Female' | 'Other';
  fatherOrHusbandName?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

const districts = [
    "Delhi", "Mumbai", "Bengaluru", "Chennai", 
    "Kolkata", "Hyderabad", "Pune", "Ludhiana"
];

export default function SettingsPage() {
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
      fatherOrHusbandName: "",
      mobile: "",
      address: "",
      district: undefined,
      gender: undefined,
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
                setUserProfile(data);
                form.reset({
                    fullName: data.fullName || "",
                    fatherOrHusbandName: data.fatherOrHusbandName || "",
                    gender: data.gender,
                    mobile: data.mobile || "",
                    address: data.address || "",
                    district: data.district,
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
    if (!name) return 'U';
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

        // Update Auth profile first
        await updateProfile(user, {
          displayName: values.fullName,
          photoURL: newPhotoURL,
        });

        // Prepare data for Firestore update
        const dataToUpdate = {
          fullName: values.fullName,
          fatherOrHusbandName: values.fatherOrHusbandName || null,
          gender: values.gender || null,
          mobile: values.mobile,
          address: values.address,
          district: values.district,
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
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader><Skeleton className="h-6 w-40"/></CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
             <Card>
              <CardHeader><Skeleton className="h-6 w-48"/></CardHeader>
              <CardContent className="space-y-6">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          </div>
       </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid gap-6 md:grid-cols-3">
          
          {/* Left Column: Profile Picture */}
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

          {/* Right Column: Form Fields */}
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal Details</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  <FormField
                    control={form.control}
                    name="fatherOrHusbandName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Father/Husband's Name</FormLabel>
                        <Input {...field} placeholder="Optional" />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                 <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Gender</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Select your gender" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Male">Male</SelectItem>
                                <SelectItem value="Female">Female</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6">
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <Input value={userProfile?.email || ""} disabled />
                  <FormDescription>Your email address cannot be changed.</FormDescription>
                </FormItem>
                <FormField
                  control={form.control}
                  name="mobile"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mobile Number</FormLabel>
                      <Input type="tel" {...field} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>Address Information</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6">
                    <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Full Address</FormLabel>
                                <Textarea
                                    rows={3}
                                    {...field}
                                    placeholder="Street, Locality, Pincode"
                                />
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="district"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>District/City</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Select your district" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {districts.map((d) => (
                                <SelectItem key={d} value={d}>{d}</SelectItem>
                                ))}
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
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

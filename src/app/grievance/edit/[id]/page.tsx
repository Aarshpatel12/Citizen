
"use client";

import { useState, useEffect, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

// UI Components
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, ArrowLeft, Save, Ban } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

// AI Flow for re-triage
import { triageGrievance } from "@/ai/flows/triage-grievance";

const formSchema = z.object({
  title: z.string().min(10, { message: "Please provide a title of at least 10 characters." }),
  description: z.string().min(50, { message: "Please provide a detailed description of at least 50 characters." }),
  category: z.string({ required_error: "Please select a department or category." }),
  location: z.string().optional(),
});

const grievanceCategories = [
  "Water", "Electricity", "Roads", "Sanitation", "Health Department",
  "Education Department", "Transport Department", "Revenue Department",
  "Public Works Department", "Other"
];

export default function EditGrievancePage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const complaintId = params.id as string;

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [pageState, setPageState] = useState<"loading" | "ready" | "not-found" | "forbidden">("loading");
  const [isSubmitting, startSubmitting] = useTransition();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      category: undefined,
      location: "",
    },
  });
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setFirebaseUser(user);
      } else {
        router.replace('/login');
      }
    });
    return () => unsubscribe();
  }, [router]);


  useEffect(() => {
    if (!firebaseUser || !complaintId) return;

    const complaintRef = doc(db, "complaints", complaintId);
    getDoc(complaintRef).then((docSnap) => {
      if (docSnap.exists()) {
        const complaintData = docSnap.data();
        if (complaintData.userId !== firebaseUser.uid) {
          setPageState("forbidden");
          toast({ variant: "destructive", title: "Access Denied", description: "You are not authorized to edit this complaint." });
          return;
        }
        if (complaintData.status !== "Pending") {
          setPageState("forbidden");
          toast({ variant: "destructive", title: "Cannot Edit", description: "This complaint is no longer in 'Pending' status and cannot be edited." });
          return;
        }

        form.reset({
            title: complaintData.title,
            description: complaintData.description,
            category: complaintData.category,
            location: complaintData.location || "",
        });
        setPageState("ready");
      } else {
        setPageState("not-found");
      }
    }).catch(error => {
        console.error("Error fetching complaint:", error);
        setPageState("not-found");
        toast({ variant: "destructive", title: "Error", description: "Could not fetch complaint details." });
    });

  }, [firebaseUser, complaintId, router, toast, form]);


  async function handleUpdateSubmit(values: z.infer<typeof formSchema>) {
    if (pageState !== "ready") return;
    
    startSubmitting(async () => {
      try {
        const complaintRef = doc(db, "complaints", complaintId);

        // Re-run AI triage on the potentially updated description
        const triageResult = await triageGrievance({ description: values.description });
        
        const updatedData = {
          ...values,
          updatedAt: serverTimestamp(),
          // Update triage data
          priority: triageResult.priority,
          severity: triageResult.severity,
          tags: triageResult.tags,
          deadline: triageResult.suggestedDeadline,
        };

        await updateDoc(complaintRef, updatedData);
        
        toast({
          title: "Complaint Updated!",
          description: "Your changes have been saved successfully.",
        });

        router.push('/citizen/dashboard');

      } catch (error) {
        console.error("Error updating complaint:", error);
        toast({
          variant: "destructive",
          title: "Update Failed",
          description: "An error occurred while saving your changes. Please try again.",
        });
      }
    });
  }

    if (pageState === "loading") {
        return (
                <Card>
                          <CardHeader>
                                      <Skeleton className="h-8 w-3/4" />
                                                  <Skeleton className="h-4 w-1/2" />
                                                            </CardHeader>
                                                                      <CardContent className="space-y-6 pt-6">
                                                                                   <div className="space-y-2">
                                                                                                   <Skeleton className="h-4 w-1/4" />
                                                                                                                   <Skeleton className="h-10 w-full" />
                                                                                                                               </div>
                                                                                                                                           <div className="space-y-2">
                                                                                                                                                           <Skeleton className="h-4 w-1/4" />
                                                                                                                                                                           <Skeleton className="h-24 w-full" />
                                                                                                                                                                                       </div>
                                                                                                                                                                                                    <div className="space-y-2">
                                                                                                                                                                                                                    <Skeleton className="h-4 w-1/3" />
                                                                                                                                                                                                                                    <Skeleton className="h-10 w-full" />
                                                                                                                                                                                                                                                </div>
                                                                                                                                                                                                                                                          </CardContent>
                                                                                                                                                                                                                                                                     <CardFooter>
                                                                                                                                                                                                                                                                                  <Skeleton className="h-11 w-48" />
                                                                                                                                                                                                                                                                                            </CardFooter>
                                                                                                                                                                                                                                                                                                    </Card>
                                                                                                                                                                                                                                                                                                        )
                                                                                                                                                                                                                                                                                                          }

                                                                                                                                                                                                                                                                                                            if (pageState === "not-found" || pageState === "forbidden") {
                                                                                                                                                                                                                                                                                                                return (
                                                                                                                                                                                                                                                                                                                        <Card>
                                                                                                                                                                                                                                                                                                                                    <CardHeader>
                                                                                                                                                                                                                                                                                                                                                    <CardTitle className="text-2xl">
                                                                                                                                                                                                                                                                                                                                                                        {pageState === "not-found" ? "Complaint Not Found" : "Permission Denied"}
                                                                                                                                                                                                                                                                                                                                                                                        </CardTitle>
                                                                                                                                                                                                                                                                                                                                                                                                        <CardDescription>
                                                                                                                                                                                                                                                                                                                                                                                                                            {pageState === "not-found"
                                                                                                                                                                                                                                                                                                                                                                                                                                                    ? "The complaint you are trying to edit does not exist."
                                                                                                                                                                                                                                                                                                                                                                                                                                                                            : "You do not have permission to edit this complaint or it is no longer editable."}
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            </CardDescription>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        </CardHeader>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    <CardContent>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     <Alert variant="destructive">
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         <Ban className="h-4 w-4" />
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             <AlertTitle>Error</AlertTitle>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 <AlertDescription>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         Please check the complaint ID or return to your dashboard.
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             </AlertDescription>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             </Alert>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         </CardContent>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     <CardFooter>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     <Button variant="outline" onClick={() => router.push('/citizen/dashboard')}>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         <ArrowLeft className="mr-2 h-4 w-4" />
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             Back to Dashboard
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             </Button>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         </CardFooter>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 </Card>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     );
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       }

  return (
      <div className="mx-auto grid w-full max-w-3xl gap-2">
          <Card>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleUpdateSubmit)}>
                <CardHeader>
                  <CardTitle className="text-2xl">Edit Complaint</CardTitle>
                  <CardDescription>
                    Update the details of your complaint below. Changes can only be made while the status is 'Pending'.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Complaint Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Large pothole on Main Street" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Detailed Description</FormLabel>
                        <FormControl>
                            <Textarea
                              placeholder="Describe the issue in detail..."
                              rows={6}
                              {...field}
                            />
                        </FormControl>
                        <FormDescription>
                          Provide as much detail as possible.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Location of Grievance</FormLabel>
                            <FormControl>
                                <Input placeholder="Location cannot be changed" {...field} disabled />
                            </FormControl>
                            <FormDescription>
                                The location of the original complaint cannot be changed during an edit.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                  />

                <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Department / Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder="Select a department or category" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {grievanceCategories.map((cat) => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />

                </CardContent>
                <CardFooter className="border-t px-6 py-4 flex justify-between">
                  <Button type="button" variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Changes
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
      </div>
  );
}

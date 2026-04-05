"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

// UI Components
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ThumbsUp, FileText, Bot, Loader2, Upload, ArrowRight, ArrowLeft, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

// AI Flows
import { autoCategorizeGrievance } from "@/ai/flows/auto-categorize-grievance";
import { suggestSimilarGrievance, SuggestSimilarGrievanceOutput } from "@/ai/flows/suggest-similar-grievance";

const formSchema = z.object({
  title: z.string().min(10, { message: "Please provide a title of at least 10 characters." }),
  description: z.string().min(50, { message: "Please provide a detailed description of at least 50 characters." }),
  category: z.string({ required_error: "Please select a department or category." }),
  photo: z.any().optional(),
});

type UserProfile = {
  district: string;
};

const grievanceCategories = [
  "Water", "Electricity", "Roads", "Sanitation", "Health Department",
  "Education Department", "Transport Department", "Revenue Department",
  "Public Works Department", "Other"
];

export default function NewGrievancePage() {
  const { toast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCategorizing, startCategorizing] = useTransition();
  const [isCheckingSimilar, startCheckingSimilar] = useTransition();

  const [similarComplaints, setSimilarComplaints] = useState<SuggestSimilarGrievanceOutput>([]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  const descriptionValue = form.watch("description");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        getDoc(doc(db, "users", user.uid)).then((docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          }
          setIsLoading(false);
        });
      } else {
        // The parent layout handles redirection
        setIsLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (descriptionValue && descriptionValue.length > 30) {
      const handler = setTimeout(() => {
        startCategorizing(async () => {
          try {
            const result = await autoCategorizeGrievance({ description: descriptionValue });
            form.setValue("category", result.suggestedCategory, { shouldValidate: true });
            toast({ title: "AI Suggestion", description: `We've suggested a category based on your description.` });
          } catch (error) {
            console.error("AI categorization failed:", error);
          }
        });
      }, 1000);

      return () => clearTimeout(handler);
    }
  }, [descriptionValue, form, toast]);

  async function handleFormSubmit(values: z.infer<typeof formSchema>) {
    if (!userProfile) {
      toast({ variant: "destructive", title: "Error", description: "Could not find user profile." });
      return;
    }

    startCheckingSimilar(async () => {
      try {
        const similar = await suggestSimilarGrievance({
          newComplaintDescription: values.description,
          newComplaintLocation: userProfile.district,
          newComplaintCategory: values.category,
        });
        setSimilarComplaints(similar);
        setStep(2);
      } catch (error) {
        console.error("Failed to check for similar grievances:", error);
        toast({ variant: "destructive", title: "AI Error", description: "Could not check for similar complaints. Proceeding to submit." });
        handleFinalSubmit(values); // Skip to confirmation on error
      }
    });
  }

  const handleFinalSubmit = (values: z.infer<typeof formSchema>) => {
    // In a real app, this is where you'd save the complaint to Firestore
    toast({
      title: "Complaint Submitted!",
      description: "Your grievance has been successfully lodged.",
      variant: "default",
    });
    setStep(3);
  };

  if (isLoading) {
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
            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                </div>
                 <div className="space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                </div>
            </div>
          </CardContent>
           <CardFooter>
             <Skeleton className="h-11 w-64" />
          </CardFooter>
        </Card>
    )
  }

  return (
      <div className="mx-auto grid w-full max-w-3xl gap-2">
        {step === 1 && (
          <Card>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)}>
                <CardHeader>
                  <CardTitle className="text-2xl">Lodge a New Complaint</CardTitle>
                  <CardDescription>
                    Fill out the details below. Our AI will assist in categorizing your issue.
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
                        <FormDescription>
                          A brief, clear title for your complaint.
                        </FormDescription>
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
                            placeholder="Describe the issue in detail, including location, time, and impact..."
                            rows={6}
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          The more detail you provide, the faster we can resolve your issue.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Department / Category
                            {isCategorizing && <Loader2 className="h-4 w-4 animate-spin" />}
                          </FormLabel>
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
                           <FormDescription>
                              AI will suggest a category as you type.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                        control={form.control}
                        name="photo"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Attach a Photo (Optional)</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <Input type="file" className="pl-12" onChange={(e) => field.onChange(e.target.files)} />
                                        <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    </div>
                                </FormControl>
                                <FormDescription>A picture can be worth a thousand words.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                  </div>
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                  <Button type="submit" disabled={isCheckingSimilar}>
                    {isCheckingSimilar ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
                    Check for Similar Complaints
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Review Similar Complaints</CardTitle>
              <CardDescription>
                We found existing complaints that seem similar to yours. Please review them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {similarComplaints.length > 0 ? (
                  <div className="space-y-4">
                      <Alert>
                          <Bot className="h-4 w-4" />
                          <AlertTitle>Save Time!</AlertTitle>
                          <AlertDescription>
                              Upvoting an existing complaint adds your voice to it, increasing its priority. This is often faster than creating a new one.
                          </AlertDescription>
                      </Alert>
                      <div className="space-y-4 rounded-lg border p-4 max-h-[400px] overflow-y-auto">
                          {similarComplaints.map((complaint) => (
                              <div key={complaint.id} className="p-4 border-b last:border-b-0">
                                  <p className="text-sm text-muted-foreground"><span className="font-bold text-primary">{complaint.category}</span> in <span className="font-semibold">{complaint.location}</span></p>
                                  <p className="font-medium mt-1">{complaint.description}</p>
                                  <p className="text-xs text-blue-600 mt-2 italic"><b>AI's reason for similarity:</b> {complaint.reasonForSimilarity}</p>
                                  <Button variant="outline" size="sm" className="mt-3">
                                      <ThumbsUp className="mr-2 h-4 w-4" /> Upvote this Complaint
                                  </Button>
                              </div>
                          ))}
                      </div>
                  </div>
              ) : (
                  <Alert>
                      <AlertTitle>No Similar Complaints Found</AlertTitle>
                      <AlertDescription>
                          We didn't find any existing issues that match yours. You can proceed with lodging your new complaint.
                      </AlertDescription>
                  </Alert>
              )}
            </CardContent>
            <CardFooter className="flex justify-between border-t px-6 py-4">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Edit
              </Button>
              <Button onClick={() => handleFinalSubmit(form.getValues())}>
                <FileText className="mr-2 h-4 w-4" />
                Continue and Lodge New Complaint
              </Button>
            </CardFooter>
          </Card>
        )}
        
        {step === 3 && (
          <Card>
              <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                      <Check className="h-8 w-8 text-green-600" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">Complaint Lodged Successfully!</h2>
                  <p className="mt-2 text-muted-foreground">
                      Your grievance has been submitted. You will receive updates in the 'My Complaints' section.
                  </p>
                  <div className="mt-6 flex justify-center gap-4">
                      <Button onClick={() => router.push('/citizen/dashboard')}>
                          Go to Dashboard
                      </Button>
                      <Button variant="outline" onClick={() => { form.reset(); setStep(1); }}>
                          Lodge Another Complaint
                      </Button>
                  </div>
              </CardContent>
          </Card>
        )}
      </div>
  );
}


"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { doc, getDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { format } from "date-fns";
import { useAppPortal } from "@/contexts/AppPortalContext";
import type { Complaint } from "@/lib/types";

// UI Components
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, ArrowLeft, Ban, ShieldAlert, FileText, CalendarDays, Tags, MapPin, Camera, Video, AlertTriangle, User, MessageSquare, CheckCircle2, Shuffle, ShieldQuestion, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const statusStyles: Record<Complaint["status"], string> = {
  Pending: "bg-amber-500 text-amber-950",
  "In-Progress": "bg-secondary text-secondary-foreground",
  Resolved: "bg-green-600 text-white",
  Rejected: "bg-rose-600 text-white",
  "Re-assignment Requested": "bg-purple-500 text-white",
  Appealed: "bg-orange-500 text-white",
};

const priorityStyles: Record<Complaint["priority"], string> = {
  High: "bg-destructive text-destructive-foreground",
  Medium: "bg-amber-500 text-amber-950",
  Low: "bg-blue-500 text-white",
};

const severityStyles: Record<Complaint["severity"], string> = {
  Critical: "bg-red-700 text-white",
  High: "bg-destructive text-destructive-foreground",
  Medium: "bg-amber-500 text-amber-950",
  Low: "bg-blue-500 text-white",
};


export default function ViewDepartmentGrievancePage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const complaintId = params.id as string;
  const { userProfile, profileStatus } = useAppPortal();

  const [pageState, setPageState] = useState<"loading" | "ready" | "not-found" | "forbidden">("loading");
  const [complaint, setComplaint] = useState<Complaint | null>(null);

  useEffect(() => {
    if (profileStatus === 'loading' || !complaintId) {
        setPageState("loading");
        return;
    }
    if (profileStatus !== 'loaded' || !userProfile) {
        setPageState("forbidden");
        toast({ variant: "destructive", title: "Access Denied", description: "Could not verify your identity." });
        router.replace('/login');
        return;
    }

    const complaintRef = doc(db, "complaints", complaintId);
    getDoc(complaintRef).then((docSnap) => {
      if (docSnap.exists()) {
        const complaintData = { id: docSnap.id, ...docSnap.data() } as Complaint;
        
        // Authorization Check for Dept Admin
        if (complaintData.category !== userProfile.assignedDepartment) {
          setPageState("forbidden");
          toast({ variant: "destructive", title: "Access Denied", description: "This complaint is not assigned to your department." });
          return;
        }

        setComplaint(complaintData);
        setPageState("ready");
      } else {
        setPageState("not-found");
      }
    }).catch(error => {
        console.error("Error fetching complaint:", error);
        setPageState("not-found");
        toast({ variant: "destructive", title: "Error", description: "Could not fetch complaint details." });
    });

  }, [userProfile, profileStatus, complaintId, router, toast]);
  
  const formatDate = (date: Timestamp | string | Date | undefined) => {
    if (!date) return 'N/A';
    const dateObj = date instanceof Timestamp ? date.toDate() : new Date(date);
    return format(dateObj, "dd MMMM, yyyy 'at' hh:mm a");
  };

  if (pageState === "loading" || !complaint) {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="space-y-8 pt-6">
                <div className="grid md:grid-cols-3 gap-6">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-24 w-full" />
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-1/4" />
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
                        ? "The complaint you are trying to view does not exist."
                        : "You do not have permission to view this complaint."}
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
                <Button variant="outline" onClick={() => router.push('/dept_admin/dashboard')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
            </CardFooter>
        </Card>
    );
  }

  return (
      <div className="mx-auto grid w-full max-w-4xl gap-6">
          <Card className="shadow-lg">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-2xl font-bold">{complaint.title}</CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-2">
                            <Badge variant="outline">#{complaint.applicationNumber}</Badge>
                            <span>from</span>
                            <span className="font-semibold">{complaint.userName}</span>
                        </CardDescription>
                    </div>
                    <Badge className={statusStyles[complaint.status]}>{complaint.status}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                <Separator />

                {complaint.status === 'Re-assignment Requested' && (
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-purple-700 flex items-center gap-2"><Shuffle className="h-5 w-5"/> Re-assignment Request Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-md border bg-purple-50/50 p-4">
                           <p><span className="font-medium text-foreground">Reason:</span> {complaint.reassignmentReason}</p>
                           <p><span className="font-medium text-foreground">Suggested Dept:</span> {complaint.suggestedDepartment}</p>
                           {complaint.reassignmentRemarks && <p className="md:col-span-2"><span className="font-medium text-foreground">Remarks:</span> {complaint.reassignmentRemarks}</p>}
                        </div>
                    </div>
                )}
                
                 {complaint.status === 'Appealed' && (
                  <Alert className="bg-orange-50 border-orange-200">
                      <ShieldQuestion className="h-4 w-4 text-orange-700" />
                      <AlertTitle className="text-orange-800 font-semibold">This Complaint Has Been Appealed</AlertTitle>
                      <AlertDescription className="text-orange-700">
                          The citizen has appealed the rejection. This case is now under review by a Super Admin.
                          <blockquote className="mt-2 text-xs italic border-l-2 pl-2 border-orange-300">
                              Citizen's Appeal Reason: "{complaint.appealReason}"
                          </blockquote>
                      </AlertDescription>
                  </Alert>
                )}
                
                {/* Triage Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-3 rounded-lg border p-3 bg-card">
                        <div className="p-2 bg-primary/10 rounded-md"><ShieldAlert className="h-6 w-6 text-primary" /></div>
                        <div>
                            <p className="text-sm text-muted-foreground">Priority</p>
                            <Badge className={priorityStyles[complaint.priority]}>{complaint.priority}</Badge>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-lg border p-3 bg-card">
                         <div className="p-2 bg-destructive/10 rounded-md"><AlertTriangle className="h-6 w-6 text-destructive" /></div>
                        <div>
                            <p className="text-sm text-muted-foreground">Severity</p>
                            <Badge className={severityStyles[complaint.severity]}>{complaint.severity}</Badge>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-lg border p-3 bg-card">
                         <div className="p-2 bg-green-500/10 rounded-md"><CalendarDays className="h-6 w-6 text-green-600" /></div>
                        <div>
                            <p className="text-sm text-muted-foreground">Resolution Deadline</p>
                            <p className="font-bold text-destructive">{formatDate(complaint.deadline)}</p>
                        </div>
                    </div>
                </div>

                {/* Citizen Details */}
                <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2"><User className="h-5 w-5"/> Submitted By</h3>
                    <div className="text-muted-foreground bg-muted/50 p-4 rounded-md border grid grid-cols-1 md:grid-cols-2 gap-2">
                        <p><span className="font-medium text-foreground">Name:</span> {complaint.userName}</p>
                        {complaint.location && <p><span className="font-medium text-foreground">Location:</span> {complaint.location}</p>}
                    </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2"><FileText className="h-5 w-5"/> Complaint Details</h3>
                    <p className="text-muted-foreground bg-muted/50 p-4 rounded-md border">{complaint.description}</p>
                </div>
                
                 {complaint.rejectionReason && (
                     <div className="space-y-2">
                        <h3 className="font-semibold flex items-center gap-2 text-destructive"><XCircle className="h-5 w-5"/> Rejection Reason</h3>
                        <p className="text-muted-foreground bg-red-50 p-4 rounded-md border border-red-200">{complaint.rejectionReason}</p>
                    </div>
                )}
                
                {/* Department Remarks */}
                {complaint.departmentRemarks && (
                     <div className="space-y-2">
                        <h3 className="font-semibold flex items-center gap-2"><MessageSquare className="h-5 w-5"/> Department Remarks</h3>
                        <p className="text-muted-foreground bg-blue-50 p-4 rounded-md border border-blue-200">{complaint.departmentRemarks}</p>
                    </div>
                )}
                
                 {/* Media */}
                {(complaint.photoURL || complaint.videoURL) && (
                    <div className="space-y-4">
                        <Separator />
                        <h3 className="font-semibold">Attached Media Evidence</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {complaint.photoURL && (
                                <div className="space-y-2">
                                    <h4 className="font-medium flex items-center gap-2 text-sm"><Camera className="h-4 w-4"/> Photo</h4>
                                    <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                                        <Image src={complaint.photoURL} alt="Complaint Photo" fill style={{objectFit: "cover"}} />
                                    </div>
                                </div>
                            )}
                            {complaint.videoURL && (
                                <div className="space-y-2">
                                     <h4 className="font-medium flex items-center gap-2 text-sm"><Video className="h-4 w-4"/> Video</h4>
                                    <video src={complaint.videoURL} controls className="w-full rounded-lg border bg-black"></video>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                
                {/* Proof of Resolution */}
                {complaint.status === 'Resolved' && (complaint.resolutionSummary || complaint.resolutionPhotoURL) && (
                    <div className="space-y-4 pt-4">
                        <Separator />
                        <h3 className="font-semibold text-lg text-green-700 flex items-center gap-2"><CheckCircle2 className="h-5 w-5"/> Proof of Resolution</h3>
                        {complaint.resolutionSummary && (
                        <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2"><FileText className="h-4 w-4"/> Resolution Summary</h4>
                            <p className="text-muted-foreground bg-green-50 p-4 rounded-md border border-green-200">{complaint.resolutionSummary}</p>
                        </div>
                        )}
                        {complaint.resolutionPhotoURL && (
                        <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2"><Camera className="h-4 w-4"/> Resolution Photo</h4>
                            <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                                <Image src={complaint.resolutionPhotoURL} alt="Resolution Photo" fill style={{objectFit: "cover"}} />
                            </div>
                        </div>
                        )}
                    </div>
                )}


                 <Separator />

                {/* Dates & Tags */}
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                         <h3 className="font-semibold flex items-center gap-2 text-sm"><Tags className="h-4 w-4"/> AI Generated Tags</h3>
                        <div className="flex flex-wrap gap-2">
                            {complaint.tags.map(tag => <Badge key={tag} variant="outline">{tag}</Badge>)}
                        </div>
                    </div>
                    <div className="space-y-2 text-sm text-muted-foreground">
                        <p><span className="font-semibold text-foreground">Submitted On:</span> {formatDate(complaint.createdAt)}</p>
                        <p><span className="font-semibold text-foreground">Last Updated:</span> {formatDate(complaint.updatedAt)}</p>
                    </div>
                </div>

            </CardContent>
            <CardFooter className="border-t bg-muted/50 p-4">
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
            </CardFooter>
          </Card>
      </div>
  );
}


"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { format } from "date-fns";
import type { Complaint } from "@/lib/types";

// UI Components
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, ArrowLeft, Ban, ShieldAlert, BadgeInfo, FileText, CalendarDays, Tags, MapPin, Camera, Video, AlertTriangle, MessageSquare, Shuffle, CheckCircle2, ShieldQuestion } from "lucide-react";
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

export default function ViewGrievancePage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const complaintId = params.id as string;

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [pageState, setPageState] = useState<"loading" | "ready" | "not-found" | "forbidden">("loading");
  const [complaint, setComplaint] = useState<Complaint | null>(null);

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
    const userRef = doc(db, "users", firebaseUser.uid);

    Promise.all([getDoc(complaintRef), getDoc(userRef)]).then(([complaintSnap, userSnap]) => {
      if (complaintSnap.exists()) {
        const complaintData = { id: complaintSnap.id, ...complaintSnap.data() } as Complaint;
        
        let userRole = 'guest';
        if (userSnap.exists()) {
            userRole = userSnap.data().role;
        }

        // Authorization check
        const isOwner = complaintData.userId === firebaseUser.uid;
        const isSuperAdmin = userRole === 'super_admin';

        if (!isOwner && !isSuperAdmin) {
          setPageState("forbidden");
          toast({ variant: "destructive", title: "Access Denied", description: "You are not authorized to view this complaint." });
          return;
        }

        setComplaint(complaintData);
        setPageState("ready");
      } else {
        setPageState("not-found");
      }
    }).catch(error => {
        console.error("Error fetching details:", error);
        setPageState("not-found");
        toast({ variant: "destructive", title: "Error", description: "Could not fetch complaint details." });
    });

  }, [firebaseUser, complaintId, router, toast]);
  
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
                <Button variant="outline" onClick={() => router.push('/citizen/dashboard')}>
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
                            <span>for</span>
                            <Badge variant="secondary">{complaint.category}</Badge>
                        </CardDescription>
                    </div>
                    <Badge className={statusStyles[complaint.status]}>{complaint.status}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                <Separator />
                
                {complaint.status === 'Rejected' && (
                  <Alert variant="destructive">
                      <XCircle className="h-4 w-4" />
                      <AlertTitle>Complaint Rejected</AlertTitle>
                      <AlertDescription>
                          Reason: {complaint.rejectionReason || "No reason provided."}
                      </AlertDescription>
                  </Alert>
                )}
                
                {complaint.status === 'Appealed' && (
                  <Alert className="bg-orange-50 border-orange-200">
                      <ShieldQuestion className="h-4 w-4 text-orange-700" />
                      <AlertTitle className="text-orange-800">Appeal Submitted</AlertTitle>
                      <AlertDescription className="text-orange-700">
                          This complaint has been appealed and is under review by a Super Admin.
                          <blockquote className="mt-2 text-xs italic border-l-2 pl-2 border-orange-300">
                              Your reason: "{complaint.appealReason}"
                          </blockquote>
                      </AlertDescription>
                  </Alert>
                )}

                {complaint.status === 'Re-assignment Requested' && (
                    <Alert variant="default" className="bg-purple-50 border-purple-200 text-purple-800">
                        <Shuffle className="h-4 w-4 !text-purple-800" />
                        <AlertTitle>Re-assignment In Progress</AlertTitle>
                        <AlertDescription>
                            This complaint has been flagged for re-assignment to a different department to ensure it is handled correctly. This may take some additional time.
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

                {/* Description */}
                <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2"><FileText className="h-5 w-5"/> Complaint Details</h3>
                    <p className="text-muted-foreground bg-muted/50 p-4 rounded-md border">{complaint.description}</p>
                </div>

                {/* Department Response */}
                {complaint.status !== 'Pending' && complaint.status !== 'Re-assignment Requested' && (
                    <div className="space-y-4 pt-4">
                        <Separator />
                        <h3 className="font-semibold text-lg text-primary">Department Response</h3>
                        {complaint.departmentRemarks && (
                             <div className="space-y-2">
                                <h4 className="font-medium flex items-center gap-2"><MessageSquare className="h-4 w-4"/> Official Remarks</h4>
                                <p className="text-muted-foreground bg-blue-50 p-4 rounded-md border border-blue-200">{complaint.departmentRemarks}</p>
                            </div>
                        )}
                        {complaint.status === 'Resolved' && (complaint.resolutionSummary || complaint.resolutionPhotoURL) && (
                            <div className="space-y-4 pt-2">
                                <h4 className="font-medium flex items-center gap-2 text-green-700"><CheckCircle2 className="h-4 w-4"/> Proof of Resolution</h4>
                                {complaint.resolutionSummary && (
                                     <div className="space-y-2">
                                        <h5 className="font-semibold flex items-center gap-2 text-sm"><FileText className="h-4 w-4"/> Resolution Summary</h5>
                                        <p className="text-muted-foreground bg-green-50 p-4 rounded-md border border-green-200">{complaint.resolutionSummary}</p>
                                    </div>
                                )}
                                {complaint.resolutionPhotoURL && (
                                    <div className="space-y-2">
                                        <h5 className="font-semibold flex items-center gap-2 text-sm"><Camera className="h-4 w-4"/> Resolution Photo</h5>
                                        <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                                            <Image src={complaint.resolutionPhotoURL} alt="Resolution Photo" fill style={{objectFit: "cover"}} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
                
                 {/* Location */}
                {complaint.location && (
                    <div className="space-y-2">
                        <h3 className="font-semibold flex items-center gap-2"><MapPin className="h-5 w-5"/> Location</h3>
                        <p className="text-muted-foreground">{complaint.location}</p>
                    </div>
                )}
                
                {/* Media */}
                {(complaint.photoURL || complaint.videoURL) && (
                    <div className="space-y-4">
                        <Separator />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {complaint.photoURL && (
                                <div className="space-y-2">
                                    <h3 className="font-semibold flex items-center gap-2"><Camera className="h-5 w-5"/> Attached Photo</h3>
                                    <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                                        <Image src={complaint.photoURL} alt="Complaint Photo" fill style={{objectFit: "cover"}} />
                                    </div>
                                </div>
                            )}
                            {complaint.videoURL && (
                                <div className="space-y-2">
                                     <h3 className="font-semibold flex items-center gap-2"><Video className="h-5 w-5"/> Attached Video</h3>
                                    <video src={complaint.videoURL} controls className="w-full rounded-lg border bg-black"></video>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                 <Separator />

                 {/* Tags */}
                <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2"><Tags className="h-5 w-5"/> AI Generated Tags</h3>
                    <div className="flex flex-wrap gap-2">
                        {complaint.tags.map(tag => <Badge key={tag} variant="outline">{tag}</Badge>)}
                    </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <p><span className="font-semibold text-foreground">Submitted On:</span> {formatDate(complaint.createdAt)}</p>
                    <p><span className="font-semibold text-foreground">Last Updated:</span> {formatDate(complaint.updatedAt)}</p>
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


"use client";

import React, { useEffect, useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, Timestamp, doc, deleteDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import type { Complaint } from "@/lib/types";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";


// Icons
import { 
  MoreHorizontal, Search, ListFilter, AlertTriangle, FileText, Trash2, Edit, Clock,
  Loader2, CheckCircle2, XCircle, Inbox, Droplet, Zap, Milestone, HeartPulse, Book,
  Bus, Landmark, Construction, Grip, FileQuestion, ShieldAlert, ShieldQuestion, Send
} from "lucide-react";

// Define Escalated as a possible display status
type DisplayStatus = Complaint['status'] | 'Escalated';

const statusStyles: Record<DisplayStatus, { badge: string; icon: React.ReactNode; }> = {
  Pending: {
    badge: "bg-chart-5/10 text-chart-5 border-chart-5/20",
    icon: <Clock className="h-3.5 w-3.5" />,
  },
  "In-Progress": {
    badge: "bg-secondary text-secondary-foreground border-border",
    icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
  },
  Resolved: {
    badge: "bg-chart-4/10 text-chart-4 border-chart-4/20",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  Rejected: {
    badge: "bg-destructive/10 text-destructive border-destructive/20",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
  "Re-assignment Requested": {
    badge: "bg-purple-100 text-purple-800 border-purple-200",
    icon: <FileQuestion className="h-3.5 w-3.5" />,
  },
  Appealed: {
    badge: "bg-orange-100 text-orange-800 border-orange-200",
    icon: <ShieldQuestion className="h-3.5 w-3.5" />,
  },
  Escalated: {
    badge: "bg-destructive/10 text-destructive border-destructive/20 font-bold",
    icon: <ShieldAlert className="h-3.5 w-3.5" />,
  },
};

const departmentIcons: Record<string, React.ElementType> = {
    Water: Droplet,
    Electricity: Zap,
    Roads: Milestone,
    Sanitation: Trash2,
    "Health Department": HeartPulse,
    "Education Department": Book,
    "Transport Department": Bus,
    "Revenue Department": Landmark,
    "Public Works Department": Construction,
    Other: Grip,
};


export function CitizenComplaintsTable() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [user, setUser] = useState<User | null>(null);

  const [complaintForAction, setComplaintForAction] = useState<Complaint | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAppealing, startAppealing] = useTransition();
  const [appealReason, setAppealReason] = useState("");
  
  const [showWithdrawAlert, setShowWithdrawAlert] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [showAppealDialog, setShowAppealDialog] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    };

    setIsLoading(true);
    const complaintsRef = collection(db, "complaints");
    const q = query(complaintsRef, where("userId", "==", user.uid));

    const unsubscribeSnap = onSnapshot(q, (snapshot) => {
      const userComplaints = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Complaint));

      userComplaints.sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return b.createdAt.toMillis() - a.createdAt.toMillis();
        }
        return 0;
      });

      setComplaints(userComplaints);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching complaints: ", error);
      setIsLoading(false);
    });

    return () => unsubscribeSnap();
  }, [user]);

  const handleWithdrawConfirm = async () => {
    if (!complaintForAction) return;

    setIsDeleting(true);
    try {
        await deleteDoc(doc(db, "complaints", complaintForAction.id));
        toast({
            title: "Complaint Withdrawn",
            description: `Complaint #${complaintForAction.applicationNumber} has been successfully withdrawn.`,
        });
    } catch (error) {
        console.error("Error withdrawing complaint:", error);
        toast({
            variant: "destructive",
            title: "Withdrawal Failed",
            description: "An error occurred while withdrawing the complaint. Please try again.",
        });
    } finally {
        setIsDeleting(false);
        setShowWithdrawAlert(false);
        setComplaintForAction(null);
    }
  };

  const handleRefile = (complaint: Complaint) => {
    const dataToSave = {
        title: `Re: ${complaint.title}`,
        description: complaint.description,
        category: complaint.category,
        location: complaint.location,
    };
    localStorage.setItem('newGrievanceFormData', JSON.stringify(dataToSave));
    setShowRejectionDialog(false);
    router.push('/grievance/new');
  };

  const handleAppealSubmit = async () => {
    if (!complaintForAction || !appealReason.trim()) {
        toast({
            variant: "destructive",
            title: "Reason Required",
            description: "Please provide a reason for your appeal.",
        });
        return;
    }

    startAppealing(async () => {
        try {
            await updateDoc(doc(db, "complaints", complaintForAction.id), {
                status: 'Appealed',
                isAppealed: true,
                appealReason: appealReason,
                appealDate: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
            toast({
                title: "Appeal Submitted",
                description: "Your appeal has been sent to the Super Admin for review.",
            });
            setShowAppealDialog(false);
            setShowRejectionDialog(false);
            setAppealReason('');
            setComplaintForAction(null);
        } catch (error) {
            console.error("Error submitting appeal:", error);
            toast({ variant: "destructive", title: "Appeal Failed", description: "Could not submit your appeal. Please try again." });
        }
    });
  };

  const filteredComplaints = useMemo(() => {
    return complaints
      .filter((complaint) => {
        const now = new Date();
        const isOverdue =
            complaint.deadline &&
            (complaint.status === 'Pending' || complaint.status === 'In-Progress' || complaint.status === 'Re-assignment Requested') &&
            parseISO(complaint.deadline) < now;
        
        const displayStatus = isOverdue ? 'Escalated' : complaint.status;

        if (statusFilter === "All") return true;
        if (statusFilter === 'Escalated') return isOverdue;
        return displayStatus === statusFilter;
      })
      .filter((complaint) => {
        const searchTermLower = searchTerm.toLowerCase();
        return (
            complaint.applicationNumber.toLowerCase().includes(searchTermLower) ||
            complaint.title.toLowerCase().includes(searchTermLower)
        )
      });
  }, [complaints, searchTerm, statusFilter]);

  const formatDate = (timestamp: Timestamp | Date) => {
    if (!timestamp) return 'N/A';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : timestamp;
    return format(date, "dd MMM, yyyy");
  };

  const renderSkeleton = () => (
    Array.from({ length: 3 }).map((_, index) => (
      <TableRow key={index}>
        <TableCell colSpan={8} className="p-0">
            <div className="flex items-center gap-4 p-4">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-16 ml-auto" />
            </div>
        </TableCell>
      </TableRow>
    ))
  );

  return (
    <>
      <Card className="shadow-lg border-primary/10 hover:shadow-xl transition-shadow duration-300">
        <CardHeader className="border-b border-primary/5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-4">
              <div>
                  <CardTitle>My Grievances</CardTitle>
                  <CardDescription>A real-time list of all grievances you have lodged.</CardDescription>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by ID or Title..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-background"
                  />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="ml-auto">
                      <ListFilter className="mr-2 h-4 w-4" />
                      Filter
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {Object.keys(statusStyles).map(status => (
                        <DropdownMenuCheckboxItem
                            key={status}
                            checked={statusFilter === status}
                            onCheckedChange={() => setStatusFilter(status === statusFilter ? "All" : status)}
                            className={cn(status === 'Escalated' && "text-destructive focus:text-destructive")}
                        >
                            {status}
                        </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="relative max-h-[60vh] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur supports-[backdrop-filter]:bg-muted/60">
                <TableRow>
                  <TableHead className="w-[180px]">Complaint No.</TableHead>
                  <TableHead className="min-w-[200px]">Title</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submission Date</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  renderSkeleton()
                ) : filteredComplaints.length > 0 ? (
                  filteredComplaints.map((complaint) => {
                    const DepartmentIcon = departmentIcons[complaint.category] || FileText;

                    const now = new Date();
                    const isOverdue =
                      complaint.deadline &&
                      (complaint.status === 'Pending' || complaint.status === 'In-Progress' || complaint.status === 'Re-assignment Requested') &&
                      parseISO(complaint.deadline) < now;

                    const displayStatus: DisplayStatus = isOverdue ? 'Escalated' : complaint.status;
                    const statusStyle = statusStyles[displayStatus];
                    
                    return (
                    <TableRow
                      key={complaint.id}
                      className={cn(
                        "border-l-4 transition-colors duration-200 hover:bg-muted/50",
                        isOverdue ? "border-destructive" : (complaint.priority === 'High' ? "border-amber-500" : "border-transparent")
                      )}
                    >
                      <TableCell className="font-semibold text-primary">
                        <div className="flex items-center gap-2">
                          {(complaint.priority === 'High' && !isOverdue) && <AlertTriangle className="h-4 w-4 text-amber-500" title="High Priority" />}
                          {isOverdue && <ShieldAlert className="h-4 w-4 text-destructive" title="This complaint is overdue" />}
                          <span>{complaint.applicationNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{complaint.title}</TableCell>
                      <TableCell>
                         <div className="flex items-center gap-2 font-medium text-foreground/80">
                           <DepartmentIcon className="h-4 w-4 text-muted-foreground" />
                           <span>{complaint.category}</span>
                         </div>
                      </TableCell>
                      <TableCell>
                        {complaint.status === 'Rejected' ? (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-destructive border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => { setComplaintForAction(complaint); setShowRejectionDialog(true); }}
                          >
                            <XCircle className="mr-2 h-4 w-4" /> View Reason
                          </Button>
                        ) : (
                          <Badge className={cn(statusStyle.badge, "gap-1.5 pl-2 pr-3")}>
                            {statusStyle.icon}
                            <span className="font-medium">{displayStatus}</span>
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono">{formatDate(complaint.createdAt)}</TableCell>
                      <TableCell className="text-muted-foreground font-mono">{formatDate(complaint.updatedAt)}</TableCell>
                      <TableCell className="font-medium text-destructive font-mono">
                        {complaint.deadline ? format(parseISO(complaint.deadline), "dd MMM, yyyy") : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem asChild>
                              <Link href={`/grievance/view/${complaint.id}`}>
                                  <FileText className="mr-2 h-4 w-4" />
                                  <span>View Details</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild disabled={complaint.status !== 'Pending'}>
                              <Link href={`/grievance/edit/${complaint.id}`}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Edit</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                              disabled={complaint.status !== 'Pending'}
                              onSelect={(e) => {
                                e.preventDefault();
                                setComplaintForAction(complaint);
                                setShowWithdrawAlert(true);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Withdraw</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )})
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Inbox className="h-12 w-12 text-muted-foreground" />
                        <div className="space-y-1">
                          <h3 className="font-semibold">No complaints found.</h3>
                          <p className="text-sm text-muted-foreground">
                              {statusFilter === 'All' ? "You haven't lodged any grievances yet." : `No complaints with status "${statusFilter}".`}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* DIALOGS FOR ACTIONS */}
      <AlertDialog open={showWithdrawAlert} onOpenChange={setShowWithdrawAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to withdraw this complaint?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the complaint record for "{complaintForAction?.title}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={handleWithdrawConfirm}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Withdraw Complaint
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><XCircle className="text-destructive" /> Complaint Rejected</DialogTitle>
            <DialogDescription>
              The department has provided the following reason for rejecting your complaint.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <blockquote className="border-l-2 pl-6 italic bg-muted p-4 rounded-md">
              {complaintForAction?.rejectionReason || "No reason was provided by the department."}
            </blockquote>
            <div>
              <h4 className="font-semibold mb-2">What can you do next?</h4>
              <p className="text-sm text-muted-foreground">
                Based on the reason, you can choose to re-file with more information or appeal the decision if you disagree.
              </p>
            </div>
          </div>
          <DialogFooter className="sm:justify-between gap-2">
            <Button variant="outline" onClick={() => { setShowRejectionDialog(false); setComplaintForAction(null); }}>
              Close
            </Button>
            <div className="flex gap-2">
              <Button onClick={() => { setShowAppealDialog(true); }}>
                Appeal Decision
              </Button>
              <Button variant="secondary" onClick={() => handleRefile(complaintForAction!)}>
                Re-file with new info
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showAppealDialog} onOpenChange={setShowAppealDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Appeal Rejection</DialogTitle>
            <DialogDescription>
              Your appeal will be sent to a Super Admin for review. Please state clearly why you believe the rejection was incorrect.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <Label htmlFor="appealReason">Reason for Appeal</Label>
            <Textarea 
              id="appealReason"
              placeholder="e.g., 'The department states this is private property, but it is a public road access...' or 'The reason provided is unclear and I request a second review...'"
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAppealDialog(false)} disabled={isAppealing}>Cancel</Button>
            <Button onClick={handleAppealSubmit} disabled={isAppealing}>
              {isAppealing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Send className="mr-2 h-4 w-4" />
              Submit Appeal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

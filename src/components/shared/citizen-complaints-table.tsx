
"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, Timestamp, doc, deleteDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useToast } from "@/hooks/use-toast";


// Icons
import { 
  MoreHorizontal, 
  Search, 
  ListFilter, 
  AlertTriangle, 
  FileText, 
  Trash2, 
  Edit,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  Inbox,
  Droplet,
  Zap,
  Milestone,
  HeartPulse,
  Book,
  Bus,
  Landmark,
  Construction,
  Grip,
  FileQuestion,
  ShieldAlert,
} from "lucide-react";

interface Complaint {
  id: string;
  applicationNumber: string;
  title: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  priority?: "High" | "Medium" | "Low";
  deadline?: string;
}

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
  // Add the new Escalated status style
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

  const [showWithdrawAlert, setShowWithdrawAlert] = useState(false);
  const [complaintToWithdraw, setComplaintToWithdraw] = useState<Complaint | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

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
    // Query without server-side ordering to avoid needing a composite index
    const q = query(complaintsRef, where("userId", "==", user.uid));

    const unsubscribeSnap = onSnapshot(q, (snapshot) => {
      const userComplaints = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Complaint));

      // Sort complaints on the client-side by creation date (newest first)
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
    if (!complaintToWithdraw) return;

    setIsDeleting(true);
    try {
        await deleteDoc(doc(db, "complaints", complaintToWithdraw.id));
        toast({
            title: "Complaint Withdrawn",
            description: `Complaint #${complaintToWithdraw.applicationNumber} has been successfully withdrawn.`,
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
        setComplaintToWithdraw(null);
    }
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
                    <DropdownMenuCheckboxItem
                      checked={statusFilter === "All"}
                      onCheckedChange={() => setStatusFilter("All")}
                    >
                      All
                    </DropdownMenuCheckboxItem>
                     <DropdownMenuCheckboxItem
                      checked={statusFilter === "Escalated"}
                      onCheckedChange={() => setStatusFilter("Escalated")}
                      className="text-destructive focus:text-destructive"
                    >
                      Escalated
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={statusFilter === "Pending"}
                      onCheckedChange={() => setStatusFilter("Pending")}
                    >
                      Pending
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={statusFilter === "In-Progress"}
                      onCheckedChange={() => setStatusFilter("In-Progress")}
                    >
                      In-Progress
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={statusFilter === "Resolved"}
                      onCheckedChange={() => setStatusFilter("Resolved")}
                    >
                      Resolved
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={statusFilter === "Rejected"}
                      onCheckedChange={() => setStatusFilter("Rejected")}
                    >
                      Rejected
                    </DropdownMenuCheckboxItem>
                     <DropdownMenuCheckboxItem
                      checked={statusFilter === "Re-assignment Requested"}
                      onCheckedChange={() => setStatusFilter("Re-assignment Requested")}
                    >
                      Re-assignment
                    </DropdownMenuCheckboxItem>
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
                        <Badge className={cn(statusStyle.badge, "gap-1.5 pl-2 pr-3")}>
                          {statusStyle.icon}
                          <span className="font-medium">{displayStatus}</span>
                        </Badge>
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
                                setComplaintToWithdraw(complaint);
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
      <AlertDialog open={showWithdrawAlert} onOpenChange={setShowWithdrawAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to withdraw this complaint?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the complaint record for "{complaintToWithdraw?.title}". This action cannot be undone.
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
    </>
  );
}

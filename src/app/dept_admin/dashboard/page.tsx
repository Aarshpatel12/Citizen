"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { collection, query, where, Timestamp, updateDoc, serverTimestamp, doc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

// UI Components
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

// Icons
import { Loader2, FileText, CheckCircle, Clock, MoreHorizontal, AlertTriangle, ServerCrash, Search, ListFilter, Calendar as CalendarIcon, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

// App Context
import { useAppPortal } from "@/contexts/AppPortalContext";


interface Complaint {
  id: string;
  applicationNumber: string;
  title: string;
  userName: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected";
  createdAt: Timestamp;
  priority?: "High" | "Medium" | "Low";
  deadline?: string;
  departmentRemarks?: string;
  location?: string;
}

const statusStyles: Record<Complaint["status"], string> = {
    Pending: "bg-amber-100 text-amber-800 border-amber-200",
    "In-Progress": "bg-blue-100 text-blue-800 border-blue-200",
    Resolved: "bg-green-100 text-green-800 border-green-200",
    Rejected: "bg-red-100 text-red-800 border-red-200",
};

export default function DepartmentDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const { userProfile, profileStatus } = useAppPortal();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [pageState, setPageState] = useState<"loading" | "error" | "success">("loading");
  
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [newStatus, setNewStatus] = useState<Complaint['status'] | ''>('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState<Date | undefined>();


  useEffect(() => {
    // Wait until profile is fully loaded or has failed
    if (profileStatus === 'loading') {
      setPageState('loading');
      return;
    }

    // If profile failed to load or user has no assigned department, show an error state.
    if (profileStatus !== 'loaded' || !userProfile?.assignedDepartment) {
      setPageState('error');
      // No need for a toast here, the UI will show an error card.
      return;
    }

    const fetchComplaints = async () => {
      setPageState('loading');
      try {
        const complaintsQuery = query(
          collection(db, "complaints"),
          where("category", "==", userProfile.assignedDepartment)
        );

        const snapshot = await getDocs(complaintsQuery);
        const deptComplaints = snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          } as Complaint))
          .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
        
        setComplaints(deptComplaints);
        setPageState('success');
      } catch (error) {
        console.error("Error fetching complaints:", error);
        toast({
          variant: 'destructive',
          title: "Error Loading Complaints",
          description: "There was an issue fetching data. You may not have the required permissions."
        });
        setPageState('error');
      }
    };

    fetchComplaints();
  }, [userProfile, profileStatus, toast]);

  const dashboardStats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const inProgress = complaints.filter(c => c.status === 'In-Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    return { total, pending, inProgress, resolved };
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((complaint) => {
      // Status Filter
      if (statusFilter !== "All" && complaint.status !== statusFilter) {
        return false;
      }
      // Priority Filter
      if (priorityFilter !== "All" && complaint.priority !== priorityFilter) {
        return false;
      }
      // Date Filter
      if (dateFilter && format(complaint.createdAt.toDate(), "yyyy-MM-dd") !== format(dateFilter, "yyyy-MM-dd")) {
        return false;
      }
      // Search Term Filter
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesSearch =
          complaint.applicationNumber.toLowerCase().includes(term) ||
          complaint.title.toLowerCase().includes(term) ||
          complaint.userName.toLowerCase().includes(term) ||
          (complaint.location && complaint.location.toLowerCase().includes(term));
        if (!matchesSearch) {
          return false;
        }
      }
      return true;
    });
  }, [complaints, searchTerm, statusFilter, priorityFilter, dateFilter]);

  const handleUpdateStatusClick = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setRemarks(complaint.departmentRemarks || '');
    setIsUpdateModalOpen(true);
  };
  
  const handleUpdateSubmit = async () => {
    if (!selectedComplaint || !newStatus) return;

    setIsSubmitting(true);
    try {
        const complaintRef = doc(db, "complaints", selectedComplaint.id);
        await updateDoc(complaintRef, {
            status: newStatus,
            departmentRemarks: remarks,
            updatedAt: serverTimestamp()
        });
        toast({ title: "Status Updated", description: `Complaint #${selectedComplaint.applicationNumber} is now '${newStatus}'.` });
        // Refetch data after update
        if (userProfile?.assignedDepartment) {
             const complaintsQuery = query(collection(db, "complaints"), where("category", "==", userProfile.assignedDepartment));
             const snapshot = await getDocs(complaintsQuery);
             const deptComplaints = snapshot.docs.map(doc => ({id: doc.id, ...doc.data() } as Complaint)).sort((a,b) => b.createdAt.toMillis() - a.createdAt.toMillis());
             setComplaints(deptComplaints);
        }

    } catch(error) {
        console.error("Failed to update status: ", error);
        toast({ variant: 'destructive', title: 'Update Failed', description: 'Could not update the complaint status.' });
    } finally {
        setIsSubmitting(false);
        setIsUpdateModalOpen(false);
        setSelectedComplaint(null);
    }
  };

  const clearFilters = () => {
      setSearchTerm("");
      setStatusFilter("All");
      setPriorityFilter("All");
      setDateFilter(undefined);
  }
  
  const hasActiveFilters = searchTerm || statusFilter !== "All" || priorityFilter !== "All" || dateFilter;


  if (pageState === "loading") {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  if (pageState === "error") {
      return (
        <Card className="flex flex-col items-center justify-center p-8 text-center h-96">
            <ServerCrash className="h-16 w-16 text-destructive mb-4" />
            <CardTitle className="text-2xl mb-2">Failed to Load Data</CardTitle>
            <CardDescription className="max-w-md">
                We couldn't fetch the complaints for your department. This might be due to a network issue or a problem with your account permissions. Please try refreshing the page.
            </CardDescription>
            <Button onClick={() => window.location.reload()} className="mt-6">Refresh Page</Button>
        </Card>
      )
  }

  return (
    <>
      <div className="mx-auto grid w-full max-w-7xl gap-6">
        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Assigned</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.total}</div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.pending}</div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In-Progress</CardTitle>
                <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.inProgress}</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resolved</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.resolved}</div>
                </CardContent>
            </Card>
        </div>

        {/* Complaints Table */}
        <Card>
            <CardHeader>
                <CardTitle>Assigned Grievances</CardTitle>
                <CardDescription>Complaints that require your department's attention.</CardDescription>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-4">
                    <div className="relative flex-grow">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by ID, title, name, or location..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-8 w-full"
                        />
                    </div>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                    "w-full sm:w-auto justify-start text-left font-normal",
                                    !dateFilter && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {dateFilter ? format(dateFilter, "PPP") : <span>Filter by date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={dateFilter} onSelect={setDateFilter} initialFocus />
                        </PopoverContent>
                    </Popover>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="w-full sm:w-auto">
                                <ListFilter className="mr-2 h-4 w-4" />
                                Filters
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Status</DropdownMenuLabel>
                            <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
                                <DropdownMenuRadioItem value="All">All</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="Pending">Pending</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="In-Progress">In-Progress</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="Resolved">Resolved</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="Rejected">Rejected</DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Priority</DropdownMenuLabel>
                            <DropdownMenuRadioGroup value={priorityFilter} onValueChange={setPriorityFilter}>
                                <DropdownMenuRadioItem value="All">All</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="High">High</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="Medium">Medium</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="Low">Low</DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {hasActiveFilters && (
                        <Button variant="ghost" onClick={clearFilters} className="text-muted-foreground">
                            <X className="mr-2 h-4 w-4" />
                            Clear
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Complaint No.</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Submitted By</TableHead>
                        <TableHead>Submitted On</TableHead>
                        <TableHead>Deadline</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                {filteredComplaints.length > 0 ? (
                    filteredComplaints.map((c) => (
                        <TableRow key={c.id} className={cn(c.priority === 'High' && 'bg-red-50/50')}>
                            <TableCell className="font-medium text-primary">{c.applicationNumber}</TableCell>
                            <TableCell>{c.title}</TableCell>
                             <TableCell>
                                {c.priority ? <Badge variant={c.priority === 'High' ? 'destructive' : c.priority === 'Medium' ? 'secondary' : 'outline'} className="flex items-center gap-1 w-fit"><AlertTriangle className={cn("h-3 w-3", c.priority !== 'High' && "hidden")} />{c.priority}</Badge> : 'N/A'}
                            </TableCell>
                            <TableCell>
                                <Badge className={cn(statusStyles[c.status], "font-medium")}>{c.status}</Badge>
                            </TableCell>
                            <TableCell>{c.userName}</TableCell>
                            <TableCell>{format(c.createdAt.toDate(), "dd MMM, yyyy")}</TableCell>
                            <TableCell className="text-destructive font-medium">{c.deadline ? format(parseISO(c.deadline), "dd MMM, yyyy") : 'N/A'}</TableCell>
                            <TableCell className="text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                        <DropdownMenuItem onClick={() => router.push(`/dept_admin/complaints/view/${c.id}`)}>View Details</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleUpdateStatusClick(c)}>Update Status</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                    ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center">
                            No grievances match your filter criteria.
                        </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      </div>

       {/* Update Status Modal */}
      <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Status for #{selectedComplaint?.applicationNumber}</DialogTitle>
            <DialogDescription>{selectedComplaint?.title}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="status-select" className="text-right">Status</label>
                <Select value={newStatus} onValueChange={(value) => setNewStatus(value as Complaint['status'])}>
                    <SelectTrigger id="status-select" className="col-span-3">
                        <SelectValue placeholder="Select new status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="In-Progress">In-Progress</SelectItem>
                        <SelectItem value="Resolved">Resolved</SelectItem>
                        <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                </Select>
            </div>
             <div className="grid grid-cols-4 items-start gap-4">
                <label htmlFor="remarks" className="text-right pt-2">Remarks</label>
                <Textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} className="col-span-3" placeholder="Add optional remarks for the citizen..."/>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUpdateModalOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateSubmit} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import dynamic from 'next/dynamic';
import { collection, query, where, Timestamp, updateDoc, serverTimestamp, doc, getDocs } from "firebase/firestore";
import { getStorage, ref as storageRef, uploadString, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase/client";
import { format, parseISO, subDays, eachDayOfInterval, isSameDay } from "date-fns";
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
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";


// Icons
import { Loader2, FileText, CheckCircle, Clock, MoreHorizontal, AlertTriangle, ServerCrash, Search, ListFilter, Calendar as CalendarIcon, X, Upload, Trash2, ArrowRightLeft, FileWarning, Map, List, PieChart as PieChartIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

// App Context & Types
import { useAppPortal } from "@/contexts/AppPortalContext";
import type { Complaint } from "@/lib/types";

// Chart Components
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

// Dynamic import for Map component
const ComplaintMap = dynamic(() => import('@/components/shared/complaint-map'), {
  ssr: false,
  loading: () => <Skeleton className="h-[60vh] w-full" />,
});


const statusStyles: Record<Complaint["status"], string> = {
    Pending: "bg-amber-100 text-amber-800 border-amber-200",
    "In-Progress": "bg-blue-100 text-blue-800 border-blue-200",
    Resolved: "bg-green-100 text-green-800 border-green-200",
    Rejected: "bg-red-100 text-red-800 border-red-200",
    "Re-assignment Requested": "bg-purple-100 text-purple-800 border-purple-200",
    Appealed: "bg-orange-100 text-orange-800 border-orange-200",
};

const grievanceCategories = [
  "Water", "Electricity", "Roads", "Sanitation", "Health Department",
  "Education Department", "Transport Department", "Revenue Department",
  "Public Works Department", "Other"
];

const resolutionChartConfig = {
  resolved: {
    label: "Resolved",
    color: "hsl(var(--chart-4))",
  },
} satisfies ChartConfig;


export default function DepartmentDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const { userProfile, profileStatus } = useAppPortal();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [pageState, setPageState] = useState<"loading" | "error" | "success">("loading");
  const [activeTab, setActiveTab] = useState("list");
  
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [newStatus, setNewStatus] = useState<Complaint['status'] | ''>('');
  const [departmentRemarks, setDepartmentRemarks] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [resolutionPhoto, setResolutionPhoto] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [complaintToReassign, setComplaintToReassign] = useState<Complaint | null>(null);
  const [reassignReason, setReassignReason] = useState("");
  const [reassignSuggestedDept, setReassignSuggestedDept] = useState("");
  const [reassignRemarks, setReassignRemarks] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState<Date | undefined>();


  const fetchComplaints = async () => {
      if (profileStatus !== 'loaded' || !userProfile?.assignedDepartment) {
          return;
      }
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

  useEffect(() => {
    if (profileStatus === 'loading') {
      setPageState('loading');
      return;
    }

    if (profileStatus !== 'loaded' || !userProfile?.assignedDepartment) {
      setPageState('error');
      return;
    }
    
    fetchComplaints();
  }, [userProfile, profileStatus, toast]);

  const dashboardStats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const inProgress = complaints.filter(c => c.status === 'In-Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    const reassignmentRequested = complaints.filter(c => c.status === 'Re-assignment Requested').length;
    return { total, pending, inProgress, resolved, reassignmentRequested };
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

  const resolutionChartData = useMemo(() => {
    const today = new Date();
    const last7Days = eachDayOfInterval({
      start: subDays(today, 6),
      end: today,
    });

    const resolvedComplaints = complaints.filter(c => c.status === 'Resolved');

    return last7Days.map(day => {
      const dailyResolved = resolvedComplaints.filter(c => {
        // A complaint is considered resolved on the day its status was last updated to 'Resolved'.
        const resolvedDate = c.updatedAt.toDate(); 
        return isSameDay(resolvedDate, day);
      }).length;
      
      return {
        date: format(day, 'EEE'), // Format as 'Mon', 'Tue', etc.
        resolved: dailyResolved,
      };
    });
  }, [complaints]);

  const tagBreakdownChartData = useMemo(() => {
    const tagCounts = complaints.reduce((acc, complaint) => {
      if (complaint.tags) {
        complaint.tags.forEach(tag => {
          const cleanTag = tag.startsWith('#') ? tag.substring(1) : tag;
          acc[cleanTag] = (acc[cleanTag] || 0) + 1;
        });
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(tagCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [complaints]);

  const tagBreakdownChartConfig = useMemo(() => {
    const config: ChartConfig = {
        complaints: {
            label: "Complaints"
        }
    };
    if (tagBreakdownChartData.length > 0) {
        tagBreakdownChartData.forEach((item, index) => {
            config[item.name] = {
                label: item.name,
                color: `hsl(var(--chart-${(index % 5) + 1}))`
            }
        });
    }
    return config;
  }, [tagBreakdownChartData]);


  const handleUpdateStatusClick = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setDepartmentRemarks(complaint.departmentRemarks || complaint.rejectionReason || '');
    setResolutionSummary('');
    setResolutionPhoto(null);
    setIsUpdateModalOpen(true);
  };

  const handleReassignClick = (complaint: Complaint) => {
    setComplaintToReassign(complaint);
    setReassignReason("");
    setReassignSuggestedDept("");
    setReassignRemarks("");
    setIsReassignModalOpen(true);
  };

  const handlePhotoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const result = loadEvent.target?.result as string;
        setResolutionPhoto(result);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleUpdateSubmit = async () => {
    if (!selectedComplaint || !newStatus) return;

    setIsSubmitting(true);

    if (newStatus === 'Resolved' && !resolutionSummary && !resolutionPhoto) {
        toast({
            variant: 'destructive',
            title: 'Proof of Resolution Required',
            description: 'To resolve a complaint, please provide a resolution summary or upload a photo.',
        });
        setIsSubmitting(false);
        return;
    }

    try {
        const complaintRef = doc(db, "complaints", selectedComplaint.id);

        let photoURL = null;
        if (resolutionPhoto) {
            const photoStorageRef = storageRef(storage, `resolutions/${selectedComplaint.id}/resolution.jpg`);
            await uploadString(photoStorageRef, resolutionPhoto, 'data_url');
            photoURL = await getDownloadURL(photoStorageRef);
        }

        const dataToUpdate: any = {
            status: newStatus,
            updatedAt: serverTimestamp(),
        };
        
        if (newStatus === 'Resolved') {
            dataToUpdate.resolutionSummary = resolutionSummary || null;
            dataToUpdate.resolutionPhotoURL = photoURL;
            dataToUpdate.departmentRemarks = departmentRemarks || null;
        } else if (newStatus === 'Rejected') {
            dataToUpdate.rejectionReason = departmentRemarks || "No reason provided.";
            dataToUpdate.departmentRemarks = null; // Clear general remarks
        } else {
            dataToUpdate.departmentRemarks = departmentRemarks || null;
        }

        await updateDoc(complaintRef, dataToUpdate);
        toast({ title: "Status Updated", description: `Complaint #${selectedComplaint.applicationNumber} is now '${newStatus}'.` });
        
        fetchComplaints();

    } catch(error) {
        console.error("Failed to update status: ", error);
        toast({ variant: 'destructive', title: 'Update Failed', description: 'Could not update the complaint status.' });
    } finally {
        setIsSubmitting(false);
        setIsUpdateModalOpen(false);
        setSelectedComplaint(null);
    }
  };

  const handleReassignSubmit = async () => {
    if (!complaintToReassign || !reassignReason || !reassignSuggestedDept) {
        toast({
            variant: 'destructive',
            title: 'Missing Information',
            description: 'Please provide a reason and suggest a new department.',
        });
        return;
    }

    setIsSubmitting(true);
    try {
        const complaintRef = doc(db, "complaints", complaintToReassign.id);
        await updateDoc(complaintRef, {
            status: "Re-assignment Requested",
            reassignmentReason: reassignReason,
            suggestedDepartment: reassignSuggestedDept,
            reassignmentRemarks: reassignRemarks,
            updatedAt: serverTimestamp(),
        });

        toast({ title: "Re-assignment Requested", description: `Complaint #${complaintToReassign.applicationNumber} has been sent for re-assignment.` });
        fetchComplaints();

    } catch (error) {
        console.error("Failed to request re-assignment:", error);
        toast({ variant: 'destructive', title: 'Request Failed', description: 'Could not submit the re-assignment request.' });
    } finally {
        setIsSubmitting(false);
        setIsReassignModalOpen(false);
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <Card
                onClick={() => setStatusFilter("All")}
                className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/50",
                    statusFilter === "All" && "bg-muted ring-2 ring-primary"
                )}
            >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Assigned</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.total}</div>
                </CardContent>
            </Card>
             <Card
                onClick={() => setStatusFilter("Pending")}
                className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/50",
                    statusFilter === "Pending" && "bg-muted ring-2 ring-primary"
                )}
             >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.pending}</div>
                </CardContent>
            </Card>
             <Card
                onClick={() => setStatusFilter("In-Progress")}
                className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/50",
                    statusFilter === "In-Progress" && "bg-muted ring-2 ring-primary"
                )}
             >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In-Progress</CardTitle>
                <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.inProgress}</div>
                </CardContent>
            </Card>
            <Card
                onClick={() => setStatusFilter("Resolved")}
                className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/50",
                    statusFilter === "Resolved" && "bg-muted ring-2 ring-primary"
                )}
            >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resolved</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.resolved}</div>
                </CardContent>
            </Card>
            <Card
                onClick={() => setStatusFilter("Re-assignment Requested")}
                className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/50",
                    statusFilter === "Re-assignment Requested" && "bg-muted ring-2 ring-primary"
                )}
            >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Re-assignment</CardTitle>
                <FileWarning className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.reassignmentRequested}</div>
                </CardContent>
            </Card>
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Weekly Resolution Activity</CardTitle>
                    <CardDescription>Complaints resolved per day over the last 7 days.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={resolutionChartConfig} className="h-[250px] w-full">
                        <BarChart data={resolutionChartData} accessibilityLayer>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                allowDecimals={false}
                            />
                            <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent hideIndicator />}
                            />
                            <Bar dataKey="resolved" fill="var(--color-resolved)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
            <Card>
              <CardHeader>
                  <CardTitle>Complaint Issue Breakdown</CardTitle>
                  <CardDescription>Common issue types based on AI-generated tags.</CardDescription>
              </CardHeader>
              <CardContent className="h-[250px] w-full">
                  {tagBreakdownChartData.length > 0 ? (
                      <ChartContainer
                          config={tagBreakdownChartConfig}
                          className="h-full w-full"
                      >
                          <PieChart accessibilityLayer>
                              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                              <Pie
                                  data={tagBreakdownChartData}
                                  dataKey="value"
                                  nameKey="name"
                                  cx="35%"
                                  cy="50%"
                                  innerRadius={60}
                                  outerRadius={85}
                                  strokeWidth={5}
                              >
                                  {tagBreakdownChartData.map((entry) => (
                                      <Cell key={`cell-${entry.name}`} fill={`var(--color-${entry.name})`} />
                                  ))}
                              </Pie>
                              <ChartLegend
                                  layout="vertical"
                                  verticalAlign="middle"
                                  align="right"
                                  wrapperStyle={{ overflowY: 'auto', maxHeight: '100%' }}
                                  content={<ChartLegendContent nameKey="name" />}
                              />
                          </PieChart>
                      </ChartContainer>
                  ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-center">
                          <PieChartIcon className="h-12 w-12 text-muted-foreground" />
                          <p className="mt-4 text-sm font-medium text-muted-foreground">No Tag Data Available</p>
                          <p className="text-xs text-muted-foreground">AI tags from complaints will appear here.</p>
                      </div>
                  )}
              </CardContent>
            </Card>
        </div>


        {/* Complaints Table & Map */}
        <Tabs defaultValue="list" value={activeTab} onValueChange={setActiveTab}>
          <div className="flex justify-between items-center mb-4">
              <TabsList>
                  <TabsTrigger value="list"><List className="mr-2"/>List View</TabsTrigger>
                  <TabsTrigger value="map"><Map className="mr-2"/>Map View</TabsTrigger>
              </TabsList>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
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
                              <DropdownMenuRadioItem value="Re-assignment Requested">Re-assignment</DropdownMenuRadioItem>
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
          </div>
          <TabsContent value="list">
             <Card>
                <CardHeader>
                    <CardTitle>Assigned Grievances</CardTitle>
                    <CardDescription>Complaints that require your department's attention.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="relative max-h-[60vh] overflow-auto">
                    <Table>
                    <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur supports-[backdrop-filter]:bg-muted/60">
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
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem 
                                                onClick={() => handleReassignClick(c)}
                                                disabled={c.status !== 'Pending'}
                                                className="text-amber-600 focus:bg-amber-100 focus:text-amber-700"
                                            >
                                                <ArrowRightLeft className="mr-2 h-4 w-4" />
                                                Not My Department
                                            </DropdownMenuItem>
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
                </div>
                </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="map">
            <Card className="h-[70vh]">
              <ComplaintMap complaints={filteredComplaints} />
            </Card>
          </TabsContent>
        </Tabs>
      </div>

       {/* Update Status Modal */}
        <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Update Status for #{selectedComplaint?.applicationNumber}</DialogTitle>
                    <DialogDescription>{selectedComplaint?.title}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="status-select" className="text-right">Status</Label>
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
                        <Label htmlFor="remarks" className="text-right pt-2">{newStatus === 'Rejected' ? 'Rejection Reason' : 'Remarks'}</Label>
                        <Textarea id="remarks" value={departmentRemarks} onChange={(e) => setDepartmentRemarks(e.target.value)} className="col-span-3" placeholder={newStatus === 'Rejected' ? 'Provide a clear reason for rejection...' : 'Add optional remarks for the citizen...'}/>
                    </div>

                    {newStatus === 'Resolved' && (
                        <>
                            <Separator />
                            <div className="space-y-4">
                                <h4 className="font-medium text-center">Proof of Resolution</h4>
                                <div className="grid items-start gap-4">
                                    <Label htmlFor="resolution-summary">Resolution Summary</Label>
                                    <Textarea id="resolution-summary" value={resolutionSummary} onChange={(e) => setResolutionSummary(e.target.value)} placeholder="Describe how the issue was resolved..."/>
                                </div>
                                <div className="flex items-center justify-center text-sm text-muted-foreground">
                                    <Separator className="flex-1" /> <span className="mx-2">OR</span> <Separator className="flex-1" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Resolution Photo</Label>
                                    <Input
                                        ref={photoInputRef}
                                        type="file"
                                        className="hidden"
                                        accept="image/png, image/jpeg, image/webp"
                                        onChange={handlePhotoFileChange}
                                    />
                                    {resolutionPhoto ? (
                                        <div className="relative w-full aspect-video">
                                            <Image src={resolutionPhoto} alt="Resolution proof" className="rounded-md object-contain border bg-muted/50" fill />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute -top-2 -right-2 h-7 w-7 rounded-full"
                                                onClick={() => {
                                                    setResolutionPhoto(null);
                                                    if (photoInputRef.current) photoInputRef.current.value = "";
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button type="button" variant="outline" className="w-full" onClick={() => photoInputRef.current?.click()}>
                                            <Upload className="mr-2 h-4 w-4" /> Upload Photo
                                        </Button>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground text-center">Please provide either a summary or a photo as proof of resolution.</p>
                            </div>
                        </>
                    )}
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
        
       {/* Re-assignment Modal */}
        <Dialog open={isReassignModalOpen} onOpenChange={setIsReassignModalOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Request Re-assignment</DialogTitle>
                    <DialogDescription>
                        Flag this complaint (#{complaintToReassign?.applicationNumber}) for re-assignment by a super admin.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="reassign-reason">Reason for Re-assignment</Label>
                        <Select value={reassignReason} onValueChange={setReassignReason}>
                            <SelectTrigger id="reassign-reason">
                                <SelectValue placeholder="Select a reason" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Wrongly Tagged">Wrongly Tagged</SelectItem>
                                <SelectItem value="Inter-departmental Issue">Inter-departmental Issue</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="reassign-suggested-dept">Suggested Department</Label>
                        <Select value={reassignSuggestedDept} onValueChange={setReassignSuggestedDept}>
                            <SelectTrigger id="reassign-suggested-dept">
                                <SelectValue placeholder="Suggest correct department" />
                            </SelectTrigger>
                            <SelectContent>
                                {grievanceCategories
                                    .filter(d => d !== userProfile?.assignedDepartment)
                                    .map(dep => <SelectItem key={dep} value={dep}>{dep}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="reassign-remarks">Additional Remarks (Optional)</Label>
                        <Textarea id="reassign-remarks" value={reassignRemarks} onChange={(e) => setReassignRemarks(e.target.value)} placeholder="Provide context for the super admin..."/>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsReassignModalOpen(false)}>Cancel</Button>
                    <Button onClick={handleReassignSubmit} disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Request Re-assignment
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </>
  );
}

    

    


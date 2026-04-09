
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { onSnapshot, collection, Timestamp, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";
import {
  format,
  subDays,
  startOfToday,
  endOfToday,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  subQuarters,
  parseISO,
} from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Loader2, BarChart2, Clock, Users, Tag, Calendar as CalendarIcon, CalendarClock,
    CalendarDays, CalendarRange, List, MoreHorizontal, FileWarning as FileWarningIcon, FilterX, BellRing,
    MapPin, User, Camera, Video, ShieldAlert, Copy, ExternalLink, ArrowUp, ArrowDown
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";


// Chart components
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Cell, Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

// Type definitions
interface Complaint {
  id: string;
  userId: string;
  applicationNumber: string;
  title: string;
  userName: string;
  description: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested" | "Appealed";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  deadline?: string;
  tags?: string[];
  priority?: "High" | "Medium" | "Low";
  severity?: "Critical" | "High" | "Medium" | "Low";
  location?: string;
  coordinates?: { lat: number; lng: number };
  photoURL?: string;
  videoURL?: string;
  rejectionReason?: string;
  appealReason?: string;
}

interface UserProfile {
  uid: string;
  role: string;
  fullName: string;
  email: string;
  assignedDepartment?: string;
  photoURL?: string;
}


// Chart configurations
const departmentChartConfig = {
  complaints: {
    label: "Complaints",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

const statusChartConfig = {
  complaints: { label: "Complaints" },
  Resolved: { label: "Resolved", color: "hsl(var(--chart-4))" },
  Pending: { label: "Pending", color: "hsl(var(--chart-5))" },
  "In-Progress": { label: "In-Progress", color: "hsl(var(--chart-2))" },
  Rejected: { label: "Rejected", color: "hsl(var(--destructive))" },
  "Re-assignment Requested": { label: "Re-assignment", color: "hsl(var(--chart-3))" },
  Appealed: { label: "Appealed", color: "hsl(var(--chart-1))" }
} satisfies ChartConfig;

const statusStyles: Record<Complaint["status"], string> = {
    Pending: "bg-amber-100 text-amber-800 border-amber-200",
    "In-Progress": "bg-blue-100 text-blue-800 border-blue-200",
    Resolved: "bg-green-100 text-green-800 border-green-200",
    Rejected: "bg-red-100 text-red-800 border-red-200",
    "Re-assignment Requested": "bg-purple-100 text-purple-800 border-purple-200",
    Appealed: "bg-orange-100 text-orange-800 border-orange-200",
};

const priorityStyles: Record<Complaint['priority'] | 'default', string> = {
  High: "bg-destructive text-destructive-foreground",
  Medium: "bg-amber-500 text-amber-950",
  Low: "bg-blue-500 text-white",
  default: "bg-muted text-muted-foreground",
};

const severityStyles: Record<Complaint['severity'] | 'default', string> = {
  Critical: "bg-red-700 text-white",
  High: "bg-destructive text-destructive-foreground",
  Medium: "bg-amber-500 text-amber-950",
  Low: "bg-blue-500 text-white",
  default: "bg-muted text-muted-foreground",
};

export default function AnalyticsPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  
  // Filter States
  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'ascending' | 'descending' }>({ key: 'createdAt', direction: 'descending' });


  // Modal State
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);


  // Data fetching for analytics
  useEffect(() => {
    setLoadingData(true);
    let complaintsLoaded = false;
    let usersLoaded = false;

    const allDataLoaded = () => {
        if(complaintsLoaded && usersLoaded) {
            setLoadingData(false);
        }
    }

    const complaintsUnsubscribe = onSnapshot(collection(db, "complaints"), (snapshot) => {
        const complaintsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Complaint);
        setAllComplaints(complaintsData);
        complaintsLoaded = true;
        allDataLoaded();
    }, (err) => {
        console.error("Error fetching complaints:", err);
        toast({variant: 'destructive', title: "Failed to load complaint data"});
        complaintsLoaded = true;
        allDataLoaded();
    });

    const usersUnsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
        const usersData = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id }) as UserProfile);
        setAllUsers(usersData);
        usersLoaded = true;
        allDataLoaded();
    }, (err) => {
        console.error("Error fetching users:", err);
        toast({variant: 'destructive', title: "Failed to load user data"});
        usersLoaded = true;
        allDataLoaded();
    });

    return () => {
        complaintsUnsubscribe();
        usersUnsubscribe();
    }
  }, [toast]);
  
  const handleViewDetails = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setIsDetailModalOpen(true);
  };

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard!", description: text });
  };

  const handleRemind = async (complaint: Complaint) => {
    try {
        await addDoc(collection(db, 'notifications'), {
            department: complaint.category,
            complaintId: complaint.id,
            complaintNumber: complaint.applicationNumber,
            complaintTitle: complaint.title,
            createdAt: serverTimestamp(),
            read: false,
            type: 'REMINDER'
        });
        toast({
            title: "Reminder Sent!",
            description: `A reminder has been sent to the ${complaint.category} department for complaint #${complaint.applicationNumber}.`,
        });
    } catch (error) {
        console.error("Error sending reminder:", error);
        toast({
            variant: 'destructive',
            title: "Failed to Send Reminder",
            description: "There was an error sending the notification.",
        });
    }
  }
  
  const formatDate = (date: Timestamp | string | Date | undefined) => {
    if (!date) return 'N/A';
    const dateObj = date instanceof Timestamp ? date.toDate() : new Date(date);
    return format(dateObj, "dd MMM, yyyy 'at' hh:mm a");
  };

  const requestSort = (key: string) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  // Date Picker Preset Handler
  const setPreset = (preset: 'today' | 'last7' | 'last30' | 'thisMonth' | 'lastQuarter') => {
    setActivePreset(preset);
    const now = new Date();
    switch (preset) {
        case 'today':
            setDateRange({ from: startOfToday(), to: endOfToday() });
            break;
        case 'last7':
            setDateRange({ from: subDays(now, 6), to: endOfToday() });
            break;
        case 'last30':
            setDateRange({ from: subDays(now, 29), to: endOfToday() });
            break;
        case 'thisMonth':
            setDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
            break;
        case 'lastQuarter':
            const lastQ = subQuarters(now, 1);
            setDateRange({ from: startOfQuarter(lastQ), to: endOfQuarter(lastQ) });
            break;
    }
  };

  const handleDateSelect = (range: DateRange | undefined) => {
    setActivePreset(null);
    setDateRange(range);
  };
  
  // Interactive Chart Click Handlers
  const handleDeptChartClick = (e: any) => {
    if (e && e.activePayload && e.activePayload.length > 0) {
      const payload = e.activePayload[0];
      if (payload && payload.payload) {
        const department = payload.payload.name;
        const status = payload.dataKey;
        if (department) setSelectedDept(department);
        if (status) setStatusFilter(status as string);
      }
    }
  };

  const handleYAxisClick = (e: any) => {
    if (e && e.value) {
      setSelectedDept(e.value);
      setStatusFilter("All");
    }
  };

  const handleStatusChartClick = (e: any) => {
    if (e && e.activePayload && e.activePayload.length > 0) {
      const payload = e.activePayload[0];
      if (payload && payload.payload) {
        const status = payload.payload.name;
        if (status) setStatusFilter(status as string);
      }
    }
  };


  // Memoized data pipelines
  const dateFilteredComplaints = useMemo(() => {
    return allComplaints.filter(c => {
      if (dateRange?.from && c.createdAt.toDate() < dateRange.from) return false;
      if (dateRange?.to) {
        const toDate = new Date(dateRange.to);
        toDate.setHours(23, 59, 59, 999);
        if (c.createdAt.toDate() > toDate) return false;
      }
      return true;
    });
  }, [allComplaints, dateRange]);

  const departmentFilteredComplaints = useMemo(() => {
    if (selectedDept === 'All') return dateFilteredComplaints;
    return dateFilteredComplaints.filter(c => c.category === selectedDept);
  }, [dateFilteredComplaints, selectedDept]);
  
  const tableFilteredComplaints = useMemo(() => {
    let filteredData = departmentFilteredComplaints;
    if (statusFilter !== 'All') {
        filteredData = departmentFilteredComplaints.filter(c => c.status === statusFilter);
    }

    if (!sortConfig.key) return filteredData;

    const sortedData = [...filteredData];
    const priorityOrder: Record<string, number> = { 'High': 3, 'Medium': 2, 'Low': 1 };
    
    sortedData.sort((a, b) => {
        const key = sortConfig.key as keyof Complaint;
        
        let comparison = 0;
        switch (key) {
            case 'priority':
                const aPriority = priorityOrder[a.priority || ''] || 0;
                const bPriority = priorityOrder[b.priority || ''] || 0;
                comparison = aPriority - bPriority;
                break;
            case 'createdAt':
            case 'updatedAt':
                comparison = (a[key] as Timestamp).toMillis() - (b[key] as Timestamp).toMillis();
                break;
            case 'deadline':
                const dateA = a.deadline ? parseISO(a.deadline).getTime() : 0;
                const dateB = b.deadline ? parseISO(b.deadline).getTime() : 0;
                comparison = dateA - dateB;
                break;
            default: // For string comparisons like userName, status, title
                const aVal = a[key as keyof Complaint] as string | undefined;
                const bVal = b[key as keyof Complaint] as string | undefined;
                comparison = String(aVal || '').localeCompare(String(bVal || ''));
        }

        return sortConfig.direction === 'ascending' ? comparison : -comparison;
    });

    return sortedData;
  }, [departmentFilteredComplaints, statusFilter, sortConfig]);
  

  // Memoized list of unique departments for the selector
  const departments = useMemo(() => {
    const deptSet = new Set<string>();
    allComplaints.forEach(c => {
      if (c.category) deptSet.add(c.category);
    });
    return ["All", ...Array.from(deptSet).sort()];
  }, [allComplaints]);

  // Memoized calculation for department comparison (only for "All" view)
  const complaintsByDept = useMemo(() => {
    if (selectedDept !== "All") return [];
    
    const counts = dateFilteredComplaints.reduce((acc, complaint) => {
      const category = complaint.category || "Other";
      if (!acc[category]) {
          acc[category] = { name: category, Pending: 0, "In-Progress": 0, Resolved: 0, Rejected: 0, "Re-assignment Requested": 0, Appealed: 0 };
      }
      if (complaint.status in acc[category]) {
        acc[category][complaint.status]++;
      }
      return acc;
    }, {} as Record<string, { name: string; Pending: number; "In-Progress": number; Resolved: number; Rejected: number; "Re-assignment Requested": number; Appealed: number; }>);

    return Object.values(counts).sort((a, b) => {
        const totalA = a.Pending + a["In-Progress"] + a.Resolved + a.Rejected + a["Re-assignment Requested"] + a.Appealed;
        const totalB = b.Pending + b["In-Progress"] + b.Resolved + b["Re-assignment Requested"] + b.Appealed;
        return totalB - totalA;
    });
  }, [dateFilteredComplaints, selectedDept]);

  // Memoized calculation for status breakdown (for single department view)
  const statusBreakdownData = useMemo(() => {
    if (selectedDept === "All") return [];

    const counts = departmentFilteredComplaints.reduce((acc, complaint) => {
        acc[complaint.status] = (acc[complaint.status] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({
        name,
        complaints: value,
        fill: `var(--color-${name})`
    }));
  }, [departmentFilteredComplaints, selectedDept]);
  
  // Memoized calculation for tag breakdown (for single department view)
  const tagBreakdownData = useMemo(() => {
    if (selectedDept === 'All') return [];
    
    const tagCounts = departmentFilteredComplaints.reduce((acc, complaint) => {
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
  }, [departmentFilteredComplaints, selectedDept]);

  const tagBreakdownChartConfig = useMemo(() => {
    const config: ChartConfig = {
        complaints: {
            label: "Complaints"
        }
    };
    if (tagBreakdownData.length > 0) {
        tagBreakdownData.forEach((item, index) => {
            config[item.name] = {
                label: item.name,
                color: `hsl(var(--chart-${(index % 5) + 1}))`
            }
        });
    }
    return config;
  }, [tagBreakdownData]);


  // Memoized calculation for department-specific metric cards
  const departmentMetrics = useMemo(() => {
    if (selectedDept === 'All' || !departmentFilteredComplaints.length) {
        return null;
    }

    // Avg Resolution Time
    const resolvedComplaints = departmentFilteredComplaints.filter(c => c.status === 'Resolved' && c.createdAt && c.updatedAt);
    let avgResolutionTime: string = "N/A";
    if (resolvedComplaints.length > 0) {
      const totalResolutionTime = resolvedComplaints.reduce((acc, c) => {
        const resolutionTime = c.updatedAt.toMillis() - c.createdAt.toMillis();
        return acc + resolutionTime;
      }, 0);
      
      const avgTimeInMillis = totalResolutionTime / resolvedComplaints.length;
      const avgTimeInHours = avgTimeInMillis / (1000 * 60 * 60);

      if (avgTimeInHours >= 24) {
        const avgTimeInDays = avgTimeInHours / 24;
        avgResolutionTime = `${avgTimeInDays.toFixed(1)} Days`;
      } else {
        avgResolutionTime = `${avgTimeInHours.toFixed(1)} Hours`;
      }
    }
    
    // Overdue Complaints
    const now = new Date();
    const overdueComplaints = departmentFilteredComplaints.filter(c => {
        let isOverdue = false;
        if ((c.status === 'Pending' || c.status === 'In-Progress' || c.status === 'Re-assignment Requested') && c.deadline) {
            try {
                const deadlineDate = parseISO(c.deadline);
                deadlineDate.setHours(23, 59, 59, 999);
                if (deadlineDate < now) {
                    isOverdue = true;
                }
            } catch (e) { /* ignore */ }
        }
        return isOverdue;
    }).length;

    // Total Workforce (Admins + Sub-members)
    const totalWorkforce = allUsers.filter(u => 
        (u.role === 'dept_sub_member' || u.role === 'dept_admin') && u.assignedDepartment === selectedDept
    ).length;

    return { avgResolutionTime, overdueComplaints, totalWorkforce };
}, [selectedDept, departmentFilteredComplaints, allUsers]);

 const citizenProfile = allUsers.find(u => u.uid === selectedComplaint?.userId);

  return (
    <>
      <div className="grid gap-6">
        <Card>
          <CardHeader className="flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart2 className="h-5 w-5 text-muted-foreground" />
                <span>
                  {selectedDept === 'All' ? 'Departmental Workload Comparison' : `${selectedDept} Department Analytics`}
                </span>
              </CardTitle>
              <CardDescription>
                {selectedDept === 'All' 
                  ? 'Breakdown of grievances by status for each department.'
                  : `Key metrics and status breakdown for grievances in the ${selectedDept} department.`
                }
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Select value={selectedDept} onValueChange={(val) => { setSelectedDept(val); setStatusFilter("All"); }}>
                  <SelectTrigger className="w-full sm:w-[240px]">
                      <SelectValue placeholder="Select a department" />
                  </SelectTrigger>
                  <SelectContent>
                      {departments.map(dept => (
                          <SelectItem key={dept} value={dept}>
                              {dept === "All" ? "All Departments" : dept}
                          </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="date"
                      variant={"outline"}
                      className={cn(
                        "w-full sm:w-[260px] justify-start text-left font-normal",
                        !dateRange && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, "LLL dd, y")} -{" "}
                            {format(dateRange.to, "LLL dd, y")}
                          </>
                        ) : (
                          format(dateRange.from, "LLL dd, y")
                        )
                      ) : (
                        <span>Pick a date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 flex" align="end">
                    <div className="flex flex-col gap-1 border-r p-2">
                      <h4 className="font-medium text-sm text-foreground px-2 py-1.5">Quick Select</h4>
                      <div className="grid grid-cols-1 gap-1">
                          <Button variant="ghost" className={cn("justify-start font-normal h-8 px-2", activePreset === 'today' && 'bg-muted font-semibold')} onClick={() => setPreset('today')}><CalendarClock className="mr-2 h-4 w-4 text-muted-foreground" />Today</Button>
                          <Button variant="ghost" className={cn("justify-start font-normal h-8 px-2", activePreset === 'last7' && 'bg-muted font-semibold')} onClick={() => setPreset('last7')}><CalendarDays className="mr-2 h-4 w-4 text-muted-foreground" />Last 7 Days</Button>
                          <Button variant="ghost" className={cn("justify-start font-normal h-8 px-2", activePreset === 'last30' && 'bg-muted font-semibold')} onClick={() => setPreset('last30')}><CalendarDays className="mr-2 h-4 w-4 text-muted-foreground" />Last 30 Days</Button>
                          <Button variant="ghost" className={cn("justify-start font-normal h-8 px-2", activePreset === 'thisMonth' && 'bg-muted font-semibold')} onClick={() => setPreset('thisMonth')}><CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />This Month</Button>
                          <Button variant="ghost" className={cn("justify-start font-normal h-8 px-2", activePreset === 'lastQuarter' && 'bg-muted font-semibold')} onClick={() => setPreset('lastQuarter')}><CalendarRange className="mr-2 h-4 w-4 text-muted-foreground" />Last Quarter</Button>
                      </div>
                    </div>
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={handleDateSelect}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
            </div>
          </CardHeader>
          <CardContent>
            {loadingData ? (
              <div className="flex h-[450px] w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                {selectedDept === 'All' ? (
                  // Global View: Workload comparison chart
                  complaintsByDept.length > 0 ? (
                    <ChartContainer config={statusChartConfig} className="h-[450px] w-full">
                      <BarChart
                        data={complaintsByDept}
                        layout="vertical"
                        margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                        accessibilityLayer
                        onClick={handleDeptChartClick}
                        className="cursor-pointer"
                      >
                        <CartesianGrid horizontal={false} />
                        <YAxis
                          dataKey="name"
                          type="category"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}
                          tickFormatter={(value) => value.length > 15 ? `${value.substring(0, 15)}...` : value}
                          className="text-xs"
                          width={120}
                          onClick={handleYAxisClick}
                          cursor="pointer"
                        />
                        <XAxis type="number" hide stacked />
                        <ChartTooltip
                          cursor={true}
                          content={<ChartTooltipContent indicator="dot" />}
                        />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar dataKey="Resolved" stackId="a" fill="var(--color-Resolved)" radius={0} />
                        <Bar dataKey="In-Progress" stackId="a" fill="var(--color-In-Progress)" radius={0} />
                        <Bar dataKey="Pending" stackId="a" fill="var(--color-Pending)" radius={0} />
                        <Bar dataKey="Re-assignment Requested" stackId="a" fill="var(--color-Re-assignment Requested)" radius={0} />
                        <Bar dataKey="Appealed" stackId="a" fill="var(--color-Appealed)" radius={0} />
                        <Bar dataKey="Rejected" stackId="a" fill="var(--color-Rejected)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ChartContainer>
                  ) : (
                    <div className="flex h-[450px] w-full flex-col items-center justify-center text-center">
                        <BarChart2 className="h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-sm font-medium text-muted-foreground">No Complaint Data Available</p>
                        <p className="text-xs text-muted-foreground">Complaint data will appear here once submitted.</p>
                    </div>
                  )
                ) : (
                  // Department Specific View
                  departmentFilteredComplaints.length > 0 ? (
                    <div className="space-y-6">
                      {departmentMetrics && (
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Avg. Resolution Time</CardTitle>
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{departmentMetrics.avgResolutionTime}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Overdue Complaints</CardTitle>
                                    <FileWarningIcon className="h-4 w-4 text-destructive" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-destructive">{departmentMetrics.overdueComplaints}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total Workforce</CardTitle>
                                    <Users className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{departmentMetrics.totalWorkforce}</div>
                                </CardContent>
                            </Card>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader>
                              <CardTitle>Status Breakdown</CardTitle>
                              <CardDescription>Current status of all complaints.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ChartContainer config={statusChartConfig} className="h-[300px] w-full">
                                  <BarChart
                                    data={statusBreakdownData}
                                    accessibilityLayer
                                    onClick={handleStatusChartClick}
                                    className="cursor-pointer"
                                  >
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} className="text-xs" />
                                    <YAxis type="number" dataKey="complaints" allowDecimals={false} />
                                    <ChartTooltip
                                      cursor={true}
                                      content={<ChartTooltipContent indicator="dot" />}
                                    />
                                    <Bar dataKey="complaints" radius={[4, 4, 0, 0]}>
                                      {statusBreakdownData.map((entry, index) => (
                                          <Cell key={`cell-${index}`} fill={entry.fill} />
                                      ))}
                                    </Bar>
                                  </BarChart>
                                </ChartContainer>
                            </CardContent>
                        </Card>

                          <Card>
                            <CardHeader>
                              <CardTitle>Common Issue Types</CardTitle>
                              <CardDescription>Breakdown by AI-generated tags.</CardDescription>
                            </CardHeader>
                            <CardContent>
                              {tagBreakdownData.length > 0 ? (
                                <ChartContainer config={tagBreakdownChartConfig} className="h-[300px] w-full">
                                    <PieChart accessibilityLayer>
                                        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                        <Pie 
                                          data={tagBreakdownData} 
                                          dataKey="value" 
                                          nameKey="name" 
                                          innerRadius={60} 
                                          outerRadius={85} 
                                          strokeWidth={5}
                                          cx="35%"
                                          cy="50%"
                                        >
                                            {tagBreakdownData.map((entry) => (
                                                <Cell key={`cell-${entry.name}`} fill={`var(--color-${entry.name})`} />
                                            ))}
                                        </Pie>
                                        <ChartLegend 
                                          content={<ChartLegendContent nameKey="name" />} 
                                          layout="vertical" 
                                          align="right" 
                                          verticalAlign="middle" 
                                          wrapperStyle={{ overflowY: 'auto', maxHeight: '100%' }}
                                        />
                                    </PieChart>
                                </ChartContainer>
                              ) : (
                                <div className="flex h-[300px] w-full flex-col items-center justify-center text-center">
                                    <Tag className="h-12 w-12 text-muted-foreground" />
                                    <p className="mt-4 text-sm font-medium text-muted-foreground">No Tag Data Available</p>
                                    <p className="text-xs text-muted-foreground">Tags will appear here as complaints are processed by AI.</p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                      </div>

                    </div>
                  ) : (
                    <div className="flex h-[450px] w-full flex-col items-center justify-center text-center">
                        <BarChart2 className="h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-sm font-medium text-muted-foreground">No Complaints Found</p>
                        <p className="text-xs text-muted-foreground">There is no data for the current selection.</p>
                    </div>
                  )
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="flex items-center gap-2"><List className="h-5 w-5" /> Filtered Grievance Data</CardTitle>
                <CardDescription>
                  The raw data corresponding to your current filter selections.
                </CardDescription>
              </div>
              {statusFilter !== 'All' && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Active Filter:</span>
                  <Badge variant="secondary" className="text-base">{statusFilter}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => setStatusFilter('All')} className="text-muted-foreground hover:text-foreground">
                    <FilterX className="mr-2 h-4 w-4" />
                    Clear
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="relative max-h-[60vh] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur supports-[backdrop-filter]:bg-muted/60">
                  <TableRow>
                    <TableHead>Complaint No.</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('priority')}>
                        <div className="flex items-center gap-1">Priority {sortConfig.key === 'priority' ? (sortConfig.direction === 'ascending' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : null}</div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('status')}>
                        <div className="flex items-center gap-1">Status {sortConfig.key === 'status' ? (sortConfig.direction === 'ascending' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : null}</div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('userName')}>
                        <div className="flex items-center gap-1">Submitted By {sortConfig.key === 'userName' ? (sortConfig.direction === 'ascending' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : null}</div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('createdAt')}>
                        <div className="flex items-center gap-1">Submitted On {sortConfig.key === 'createdAt' ? (sortConfig.direction === 'ascending' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : null}</div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('deadline')}>
                        <div className="flex items-center gap-1">Deadline {sortConfig.key === 'deadline' ? (sortConfig.direction === 'ascending' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : null}</div>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingData ? (
                    [...Array(5)].map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={9}><Skeleton className="h-8 w-full" /></TableCell>
                      </TableRow>
                    ))
                  ) : tableFilteredComplaints.length > 0 ? (
                    tableFilteredComplaints.map((c) => {
                      const now = new Date();
                      let isOverdue = false;
                      if ((c.status === 'Pending' || c.status === 'In-Progress' || c.status === 'Re-assignment Requested') && c.deadline) {
                          try {
                              const deadlineDate = parseISO(c.deadline);
                              deadlineDate.setHours(23, 59, 59, 999); // Consider end of day
                              if (deadlineDate < now) {
                                  isOverdue = true;
                              }
                          } catch (e) {
                              // Invalid date format, ignore
                          }
                      }
                      return (
                          <TableRow key={c.id} className={cn(isOverdue && "bg-destructive/10")}>
                            <TableCell className="font-medium text-primary">{c.applicationNumber}</TableCell>
                            <TableCell>{c.title}</TableCell>
                            <TableCell>{c.category}</TableCell>
                            <TableCell>
                              <Badge variant={c.priority === 'High' ? 'destructive' : c.priority === 'Medium' ? 'secondary' : 'outline'}>
                                {c.priority || 'N/A'}
                              </Badge>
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
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuItem onClick={() => handleViewDetails(c)} className="cursor-pointer">
                                      <List className="mr-2 h-4 w-4" />
                                      View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleRemind(c)}>
                                      <BellRing className="mr-2 h-4 w-4" />
                                      Remind Department
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="h-24 text-center">
                        No grievances match your filter criteria.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="sm:max-w-3xl">
          {selectedComplaint && (
            <>
              <DialogHeader className="pr-12">
                <DialogTitle className="text-2xl font-bold">{selectedComplaint.title}</DialogTitle>
                <DialogDescription className="flex items-center gap-2 pt-1">
                  <span className="font-mono text-sm text-foreground">#{selectedComplaint.applicationNumber}</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleCopyToClipboard(selectedComplaint.applicationNumber)}>
                    <Copy className="h-3 w-3"/>
                  </Button>
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-[70vh] pr-6">
                <div className="space-y-6 my-4">
                    {/* CORE COMPLAINT INFORMATION */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold border-b pb-2">Core Complaint Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div>
                                <p className="font-medium text-muted-foreground">Submission Date</p>
                                <p>{formatDate(selectedComplaint.createdAt)}</p>
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground">Last Updated</p>
                                <p>{formatDate(selectedComplaint.updatedAt)}</p>
                            </div>
                            <div className="md:col-span-2">
                                <p className="font-medium text-muted-foreground flex items-center gap-2"><User className="h-4 w-4"/> Citizen Profile</p>
                                <div className="mt-1 flex items-center gap-4 rounded-md border p-3">
                                   <div>
                                     <p className="font-semibold">{citizenProfile?.fullName}</p>
                                     <p className="text-xs text-muted-foreground">{citizenProfile?.email}</p>
                                   </div>
                                </div>
                            </div>
                        </div>
                        <div>
                            <p className="font-medium text-muted-foreground mb-1">Description</p>
                            <p className="p-4 rounded-md bg-muted/50 border text-foreground/80">{selectedComplaint.description}</p>
                        </div>
                        {(selectedComplaint.photoURL || selectedComplaint.videoURL) && (
                            <div>
                                <p className="font-medium text-muted-foreground mb-2">Evidence</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {selectedComplaint.photoURL && (
                                        <div className="space-y-2">
                                            <h4 className="font-medium flex items-center gap-2 text-sm"><Camera className="h-4 w-4"/> Photo</h4>
                                            <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                                                <Image src={selectedComplaint.photoURL} alt="Complaint Photo" fill style={{objectFit: "cover"}} />
                                            </div>
                                        </div>
                                    )}
                                    {selectedComplaint.videoURL && (
                                        <div className="space-y-2">
                                            <h4 className="font-medium flex items-center gap-2 text-sm"><Video className="h-4 w-4"/> Video</h4>
                                            <video src={selectedComplaint.videoURL} controls className="w-full rounded-lg border bg-black"></video>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                    
                    {(selectedComplaint.rejectionReason || selectedComplaint.appealReason) && (
                        <>
                            <Separator />
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold border-b pb-2">Rejection & Appeal Context</h3>
                                {selectedComplaint.rejectionReason && (
                                    <div className="space-y-2">
                                        <p className="font-medium text-muted-foreground">Department's Rejection Reason</p>
                                        <blockquote className="p-4 rounded-md bg-red-50 border border-red-200 text-red-900 text-sm italic">
                                            {selectedComplaint.rejectionReason}
                                        </blockquote>
                                    </div>
                                )}
                                {selectedComplaint.appealReason && (
                                    <div className="space-y-2">
                                        <p className="font-medium text-muted-foreground">Citizen's Appeal Reason</p>
                                        <blockquote className="p-4 rounded-md bg-blue-50 border border-blue-200 text-blue-900 text-sm">
                                            {selectedComplaint.appealReason}
                                        </blockquote>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    <Separator />

                    {/* ADMINISTRATIVE CONTEXT */}
                    <div className="space-y-4">
                         <h3 className="text-lg font-semibold border-b pb-2">Administrative Context</h3>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div>
                                <p className="font-medium text-muted-foreground">Assigned Department</p>
                                <p><Badge variant="outline">{selectedComplaint.category}</Badge></p>
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground">Current Status</p>
                                <p><Badge className={cn(statusStyles[selectedComplaint.status], "font-medium")}>{selectedComplaint.status}</Badge></p>
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground flex items-center gap-2"><ShieldAlert className="h-4 w-4"/> Priority</p>
                                <p><Badge className={cn(priorityStyles[selectedComplaint.priority || 'default'])}>{selectedComplaint.priority || 'N/A'}</Badge></p>
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground flex items-center gap-2"><FileWarningIcon className="h-4 w-4"/> Severity</p>
                                <p><Badge className={cn(severityStyles[selectedComplaint.severity || 'default'])}>{selectedComplaint.severity || 'N/A'}</Badge></p>
                            </div>
                             <div>
                                <p className="font-medium text-muted-foreground">Resolution Deadline</p>
                                <p className="font-semibold text-destructive">{selectedComplaint.deadline ? format(parseISO(selectedComplaint.deadline), 'PPP') : 'N/A'}</p>
                            </div>
                         </div>
                         {selectedComplaint.location && (
                            <div>
                                <p className="font-medium text-muted-foreground flex items-center gap-2"><MapPin className="h-4 w-4"/> Geographic Data</p>
                                <div className="mt-1 flex items-center justify-between gap-4 rounded-md border p-3">
                                    <p className="text-foreground/90">{selectedComplaint.location}</p>
                                    {selectedComplaint.coordinates && (
                                        <Button asChild variant="outline" size="sm">
                                            <a href={`https://www.google.com/maps?q=${selectedComplaint.coordinates.lat},${selectedComplaint.coordinates.lng}`} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="mr-2 h-3 w-3"/> Map
                                            </a>
                                        </Button>
                                    )}
                                </div>
                            </div>
                         )}
                    </div>
                </div>
              </ScrollArea>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}


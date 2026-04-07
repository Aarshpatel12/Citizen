
"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { onSnapshot, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";


// UI Components
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Users, Shield, FileText, CheckCircle, BarChart2, Rss, UserPlus, FilePlus, Trophy, Megaphone, TrendingUp, Download, ArrowUp, ArrowDown, Crown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { CreateDeptAdminModal } from "@/components/shared/create-dept-admin-modal";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";


// Chart components
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface UserProfile {
  uid: string;
  role: string;
  fullName: string;
  email: string;
  district?: string;
  assignedDepartment?: string;
  createdAt: Timestamp;
}

interface Complaint {
  id: string;
  applicationNumber: string;
  userName: string;
  title: string;
  description: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  deadline?: string;
  priority?: "High" | "Medium" | "Low";
  severity?: "Critical" | "High" | "Medium" | "Low";
  location?: string;
  tags?: string[];
}


interface ActivityEvent {
    id: string;
    type: 'NEW_USER' | 'NEW_COMPLAINT' | 'COMPLAINT_RESOLVED';
    timestamp: Timestamp;
    data: any;
}


const departmentChartConfig = {
  complaints: {
    label: "Complaints",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;


export default function SuperAdminDashboard() {
  const { toast } = useToast();

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Data fetching for dashboard
  useEffect(() => {
    setLoadingData(true);

    const usersUnsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
        const usersData = snapshot.docs.map(doc => ({...doc.data(), uid: doc.id }) as UserProfile);
        setAllUsers(usersData);
    }, (err) => {
        console.error("Error fetching users:", err);
        toast({variant: 'destructive', title: "Failed to load users"});
    });

    const complaintsUnsubscribe = onSnapshot(collection(db, "complaints"), (snapshot) => {
        const complaintsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Complaint);
        setAllComplaints(complaintsData);
    }, (err) => {
        console.error("Error fetching complaints:", err);
        toast({variant: 'destructive', title: "Failed to load complaints"});
    });
    
    // Combine loading state - ensure we show skeletons for a moment
    const timer = setTimeout(() => setLoadingData(false), 500);

    return () => {
        clearTimeout(timer);
        usersUnsubscribe();
        complaintsUnsubscribe();
    }
  }, [toast]);

  const dashboardStats = useMemo(() => {
    const totalUsers = allUsers.length;
    const deptAdmins = allUsers.filter(u => u.role === 'dept_admin').length;
    const totalComplaints = allComplaints.length;
    const resolvedComplaints = allComplaints.filter(c => c.status === 'Resolved');
    const resolutionRate = totalComplaints > 0 ? (resolvedComplaints.length / totalComplaints) * 100 : 0;

    const compliantResolved = resolvedComplaints.filter(c => {
        if (!c.deadline || !c.updatedAt) return false;
        try {
            const deadlineDate = new Date(c.deadline);
            deadlineDate.setHours(23, 59, 59, 999); // End of day for deadline
            const resolvedDate = c.updatedAt.toDate();
            return resolvedDate <= deadlineDate;
        } catch(e) {
            return false;
        }
    }).length;

    const slaCompliance = resolvedComplaints.length > 0 ? (compliantResolved / resolvedComplaints.length) * 100 : 0;

    return {
        totalUsers,
        deptAdmins,
        totalComplaints,
        resolutionRate: resolutionRate.toFixed(1),
        slaCompliance: slaCompliance.toFixed(1),
    };
  }, [allUsers, allComplaints]);
  
  const complaintsByDept = useMemo(() => {
    const counts = allComplaints.reduce((acc, complaint) => {
      const category = complaint.category || "Other";
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({
      name,
      complaints: value,
    }))
    .sort((a, b) => b.complaints - a.complaints);
  }, [allComplaints]);

  const unresolvedByDept = useMemo(() => {
    const unresolvedStatuses: Complaint['status'][] = ["Pending", "In-Progress", "Re-assignment Requested"];
    const counts = allComplaints
        .filter(c => unresolvedStatuses.includes(c.status))
        .reduce((acc, complaint) => {
            const category = complaint.category || "Other";
            acc[category] = (acc[category] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({
      name,
      complaints: value,
    }))
    .sort((a, b) => b.complaints - a.complaints);
  }, [allComplaints]);

  const unresolvedChartConfig = useMemo(() => {
    const config: ChartConfig = {
        complaints: {
            label: "Complaints"
        }
    };
    if (unresolvedByDept.length > 0) {
        unresolvedByDept.forEach((item, index) => {
            config[item.name] = {
                label: item.name,
                color: `hsl(var(--chart-${(index % 5) + 1}))`
            }
        });
    }
    return config;
  }, [unresolvedByDept]);

  const efficiencyLeaderboard = useMemo(() => {
    const totalComplaintsByCategory = allComplaints.reduce((acc, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const resolvedComplaints = allComplaints.filter(c => c.status === 'Resolved');
    
    const deptData: Record<string, { 
        totalTime: number; 
        resolvedCount: number; 
        compliantCount: number;
    }> = {};

    resolvedComplaints.forEach(c => {
      if (!c.createdAt || !c.updatedAt) return;
      
      const resolutionTime = c.updatedAt.toMillis() - c.createdAt.toMillis();
      
      if (!deptData[c.category]) {
        deptData[c.category] = { totalTime: 0, resolvedCount: 0, compliantCount: 0 };
      }
      deptData[c.category].totalTime += resolutionTime;
      deptData[c.category].resolvedCount += 1;
      
      if (c.deadline) {
        try {
          const deadlineDate = new Date(c.deadline);
          deadlineDate.setHours(23, 59, 59, 999);
          if (c.updatedAt.toDate() <= deadlineDate) {
            deptData[c.category].compliantCount += 1;
          }
        } catch(e) {/* ignore invalid date */}
      }
    });

    return Object.entries(deptData).map(([department, data]) => {
      const avgTimeInMillis = data.totalTime / data.resolvedCount;
      const avgTimeInHours = avgTimeInMillis / (1000 * 60 * 60);
      const avgTimeInDays = avgTimeInHours / 24;

      let formattedTime;
      if (avgTimeInDays >= 1) {
        formattedTime = `${avgTimeInDays.toFixed(1)} days`;
      } else {
        formattedTime = `${avgTimeInHours.toFixed(1)} hours`;
      }
      
      const totalInCategory = totalComplaintsByCategory[department] || 0;
      const resolutionRate = totalInCategory > 0 ? (data.resolvedCount / totalInCategory) * 100 : 0;
      const slaCompliance = data.resolvedCount > 0 ? (data.compliantCount / data.resolvedCount) * 100 : 0;
      
      const mockChange = (Math.random() - 0.5) * 5;

      return {
        department,
        avgTime: formattedTime,
        sortKey: avgTimeInMillis,
        resolutionRate,
        slaCompliance,
        change: mockChange,
      };
    })
    .sort((a, b) => a.sortKey - b.sortKey);

  }, [allComplaints]);

  const activityFeed = useMemo(() => {
    const userEvents: ActivityEvent[] = allUsers.map(user => ({
        id: `user-${user.uid}`,
        type: 'NEW_USER',
        timestamp: user.createdAt,
        data: { name: user.fullName, role: user.role, department: user.assignedDepartment }
    }));

    const complaintEvents: ActivityEvent[] = allComplaints.map(complaint => ({
        id: `complaint-${complaint.id}`,
        type: 'NEW_COMPLAINT',
        timestamp: complaint.createdAt,
        data: { userName: complaint.userName, category: complaint.category }
    }));

    const resolvedEvents: ActivityEvent[] = allComplaints
        .filter(c => c.status === 'Resolved')
        .map(complaint => ({
            id: `resolved-${complaint.id}`,
            type: 'COMPLAINT_RESOLVED',
            timestamp: complaint.updatedAt,
            data: { id: complaint.applicationNumber, category: complaint.category }
        }));
    
    const validFeed = [...userEvents, ...complaintEvents, ...resolvedEvents]
      .filter(event => event.timestamp && typeof event.timestamp.toMillis === 'function');
      
    validFeed.sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis());
    
    return validFeed.slice(0, 15);
  }, [allUsers, allComplaints]);


  const handleDownloadReport = () => {
    if (allComplaints.length === 0) {
      toast({
        variant: "destructive",
        title: "No Data to Export",
        description: "There are no complaints to include in the report.",
      });
      return;
    }

    const headers = [
      "Application Number", "Title", "Category", "Status",
      "Submitted By", "Submitted On", "Last Updated", "Deadline",
      "Priority", "Severity", "Location", "Description", "Tags"
    ];
    
    const escapeCsvField = (field: string | undefined | null) => {
        if (field === null || field === undefined) return '';
        const stringField = String(field);
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
            return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
    };

    const rows = allComplaints.map(c => [
      escapeCsvField(c.applicationNumber),
      escapeCsvField(c.title),
      escapeCsvField(c.category),
      escapeCsvField(c.status),
      escapeCsvField(c.userName),
      c.createdAt ? c.createdAt.toDate().toISOString() : 'N/A',
      c.updatedAt ? c.updatedAt.toDate().toISOString() : 'N/A',
      escapeCsvField(c.deadline),
      escapeCsvField(c.priority),
      escapeCsvField(c.severity),
      escapeCsvField(c.location),
      escapeCsvField(c.description),
      c.tags ? escapeCsvField(c.tags.join(';')) : 'N/A'
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      const date = new Date();
      const fileName = `CivicConnect_Report_${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}.csv`;
      link.setAttribute("href", url);
      link.setAttribute("download", fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
    
    toast({
        title: "Report Downloaded",
        description: "The complaints report has been successfully generated.",
    });
  };


  const renderActivity = (event: ActivityEvent) => {
    const timeAgo = formatDistanceToNow(event.timestamp.toDate(), { addSuffix: true });
    switch(event.type) {
        case 'NEW_USER':
            const { name, role, department } = event.data;
            if (role === 'dept_admin') {
                return <><p><span className="font-semibold">{name}</span> onboarded as <span className="font-semibold">{department} Dept. Admin</span>.</p><p className="text-xs text-muted-foreground">{timeAgo}</p></>;
            }
            return <><p>New citizen <span className="font-semibold">{name}</span> registered.</p><p className="text-xs text-muted-foreground">{timeAgo}</p></>;
        case 'NEW_COMPLAINT':
            return <><p>New grievance submitted for the <span className="font-semibold">{event.data.category}</span> department.</p><p className="text-xs text-muted-foreground">{timeAgo}</p></>;
        case 'COMPLAINT_RESOLVED':
            return <><p>A <span className="font-semibold">{event.data.category}</span> complaint was resolved.</p><p className="text-xs text-muted-foreground">{timeAgo}</p></>;
        default:
            return null;
    }
  }

  const activityIcons: Record<ActivityEvent['type'], React.ReactNode> = {
    NEW_USER: <UserPlus className="h-4 w-4 text-blue-500" />,
    NEW_COMPLAINT: <FilePlus className="h-4 w-4 text-amber-500" />,
    COMPLAINT_RESOLVED: <CheckCircle className="h-4 w-4 text-green-500" />,
  }

  const rankColors = ["text-amber-500", "text-slate-500", "text-amber-700"];

  return (
    <div className="mx-auto grid w-full max-w-7xl items-start gap-6 xl:grid-cols-3">
        {/* Main Content Column */}
        <div className="grid auto-rows-max items-start gap-6 xl:col-span-2">
            {/* Stat Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{loadingData ? <Loader2 className="h-6 w-6 animate-spin" /> : dashboardStats.totalUsers}</div>
                    <p className="text-xs text-muted-foreground">All registered users</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Department Admins</CardTitle>
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{loadingData ? <Loader2 className="h-6 w-6 animate-spin" /> : dashboardStats.deptAdmins}</div>
                    <p className="text-xs text-muted-foreground">Nodal officers onboarded</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{loadingData ? <Loader2 className="h-6 w-6 animate-spin" /> : dashboardStats.totalComplaints}</div>
                    <p className="text-xs text-muted-foreground">Grievances lodged platform-wide</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Resolution Rate</CardTitle>
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{loadingData ? <Loader2 className="h-6 w-6 animate-spin" /> : `${dashboardStats.resolutionRate}%`}</div>
                    <p className="text-xs text-muted-foreground">Of all complaints resolved</p>
                    </CardContent>
                </Card>
            </div>
            
            <div className="grid gap-6 sm:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <BarChart2 className="h-5 w-5 text-muted-foreground" />
                            <span>Complaints by Department</span>
                        </CardTitle>
                        <CardDescription>
                            Total grievances per department.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!loadingData && complaintsByDept.length > 0 ? (
                            <ChartContainer config={departmentChartConfig} className="h-[250px] w-full">
                                <BarChart data={complaintsByDept} layout="vertical" accessibilityLayer margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                                    <CartesianGrid horizontal={false} />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={8}
                                        tickFormatter={(value) => value.substring(0, 10)}
                                        className="text-xs"
                                    />
                                    <XAxis type="number" hide />
                                    <ChartTooltip
                                        cursor={true}
                                        content={<ChartTooltipContent indicator="dot" />}
                                    />
                                    <Bar dataKey="complaints" fill="var(--color-complaints)" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ChartContainer>
                        ) : (
                            <div className="flex h-[250px] w-full flex-col items-center justify-center text-center">
                                <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
                                <p className="mt-4 text-sm font-medium text-muted-foreground">Loading chart data...</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Resolution Performance</CardTitle>
                        <CardDescription>
                            Unresolved complaints by dept.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="h-[250px] w-full">
                        {!loadingData && unresolvedByDept.length > 0 ? (
                            <ChartContainer
                                config={unresolvedChartConfig}
                                className="h-full w-full"
                            >
                                <PieChart>
                                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                    <Pie
                                        data={unresolvedByDept}
                                        dataKey="complaints"
                                        nameKey="name"
                                        innerRadius={50}
                                        outerRadius={80}
                                        strokeWidth={5}
                                    >
                                        {unresolvedByDept.map((entry) => (
                                            <Cell key={`cell-${entry.name}`} fill={`var(--color-${entry.name})`} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                        ) : (
                            <div className="flex h-[250px] w-full flex-col items-center justify-center text-center">
                                {loadingData ? (
                                    <>
                                        <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
                                        <p className="mt-4 text-sm font-medium text-muted-foreground">Loading chart data...</p>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="h-12 w-12 text-green-500" />
                                        <p className="mt-4 text-sm font-medium text-muted-foreground">Great work! No unresolved complaints.</p>
                                    </>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-muted-foreground" />
                        <span>Advanced Reporting</span>
                    </CardTitle>
                    <CardDescription>Key performance indicators and data exports.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-6 sm:grid-cols-2">
                    <div className="flex flex-col justify-between rounded-lg border p-4">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">SLA Compliance</p>
                            <p className="text-xs text-muted-foreground">Resolved within deadline</p>
                        </div>
                        <p className="text-4xl font-bold">{loadingData ? <Loader2 className="h-8 w-8 animate-spin" /> : `${dashboardStats.slaCompliance}%`}</p>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-4 rounded-lg border p-4">
                        <p className="text-sm text-center text-muted-foreground">Download a full report of all grievances for offline analysis.</p>
                        <Button onClick={handleDownloadReport} className="w-full">
                            <Download className="mr-2 h-4 w-4" />
                            Download Report
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>

        {/* Right Sidebar Column */}
        <div className="grid auto-rows-max items-start gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                    <CardDescription>Perform common administrative tasks.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                    <CreateDeptAdminModal />
                    <Button variant="outline" disabled>
                        <Megaphone className="mr-2 h-4 w-4" />
                        Platform Broadcast (Soon)
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-muted-foreground" />
                        <span>Efficiency Leaderboard</span>
                    </CardTitle>
                    <CardDescription>Avg. time to resolve complaints & SLA compliance.</CardDescription>
                </CardHeader>
                <CardContent className="h-auto md:h-[450px] overflow-y-auto pr-2">
                    {loadingData ? (
                        <div className="space-y-4">
                        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
                    </div>
                    ) : efficiencyLeaderboard.length > 0 ? (
                        <div className="space-y-4">
                            {efficiencyLeaderboard.map((item, index) => {
                                const isTopPerformer = index === 0;
                                return (
                                    <div key={item.department} className={cn(
                                        "rounded-lg border p-4 transition-all",
                                        isTopPerformer ? "bg-amber-50 border-amber-200 shadow-md" : "bg-card"
                                    )}>
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className={cn(
                                                    "flex h-7 w-7 items-center justify-center rounded-full font-bold",
                                                    isTopPerformer ? "bg-amber-400 text-white" : "bg-muted text-muted-foreground"
                                                )}>
                                                    {isTopPerformer ? <Crown className="h-4 w-4" /> : index + 1}
                                                </span>
                                                <div>
                                                    <p className="font-semibold">{item.department}</p>
                                                    {isTopPerformer && <Badge className="bg-amber-500 hover:bg-amber-500/90 -mt-1">Best Performer</Badge>}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-lg tabular-nums">{item.avgTime}</p>
                                                <div className={cn(
                                                    "flex items-center justify-end gap-1 text-xs",
                                                    item.change < 0 ? "text-green-600" : "text-red-600"
                                                )}>
                                                    {item.change < 0 ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                                                    <span>{Math.abs(item.change).toFixed(1)}h</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-3">
                                            <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                                <span>SLA Compliance</span>
                                                <span>{item.slaCompliance.toFixed(0)}%</span>
                                            </div>
                                            <Progress value={item.slaCompliance} className="h-2" />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
                            <Trophy className="h-10 w-10 text-muted-foreground" />
                            <p className="mt-4 text-sm font-medium text-muted-foreground">No resolved complaints yet.</p>
                            <p className="text-xs text-muted-foreground">Leaderboard will populate as departments resolve issues.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                    <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Rss className="h-5 w-5 text-muted-foreground" />
                        <span>Global Activity Feed</span>
                    </CardTitle>
                    <CardDescription>
                        A live stream of recent events.
                    </CardDescription>
                </CardHeader>
                <CardContent className="h-[450px] overflow-y-auto pr-2">
                        {loadingData ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                        </div>
                    ) : activityFeed.length > 0 ? (
                        <div className="space-y-4">
                            {activityFeed.map(event => (
                                <div key={event.id} className="flex items-start gap-3 text-sm">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted mt-0.5">
                                        {activityIcons[event.type]}
                                    </div>
                                    <div className="flex-1">
                                        {renderActivity(event)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                            <Rss className="h-10 w-10 text-muted-foreground" />
                            <p className="mt-4 text-sm font-medium text-muted-foreground">No recent activity.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

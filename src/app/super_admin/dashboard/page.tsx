"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { onSnapshot, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";

// UI Components
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Users, Shield, FileText, CheckCircle, BarChart2 } from "lucide-react";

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
  createdAt: Timestamp;
}

interface Complaint {
  id: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested";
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
    const resolvedComplaints = allComplaints.filter(c => c.status === 'Resolved').length;
    const resolutionRate = totalComplaints > 0 ? (resolvedComplaints / totalComplaints) * 100 : 0;

    return {
        totalUsers,
        deptAdmins,
        totalComplaints,
        resolutionRate: resolutionRate.toFixed(1)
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
    })).sort((a, b) => b.complaints - a.complaints);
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
    })).sort((a, b) => b.complaints - a.complaints);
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

  return (
    <div className="mx-auto grid w-full max-w-7xl items-start gap-6">
        {/* Stat Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
        
         <div className="grid gap-6 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BarChart2 className="h-5 w-5 text-muted-foreground" />
                        <span>Complaints by Department</span>
                    </CardTitle>
                    <CardDescription>
                        A breakdown of total grievances assigned to each department.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {!loadingData && complaintsByDept.length > 0 ? (
                        <ChartContainer config={departmentChartConfig} className="h-[300px] w-full">
                            <BarChart data={complaintsByDept} accessibilityLayer margin={{ top: 5, right: 20, left: -5, bottom: 5 }}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    tickFormatter={(value) => value.substring(0, 10)}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                />
                                <ChartTooltip
                                    cursor={true}
                                    content={<ChartTooltipContent indicator="dot" />}
                                />
                                <Bar dataKey="complaints" fill="var(--color-complaints)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    ) : (
                        <div className="flex h-[300px] w-full flex-col items-center justify-center text-center">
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
                        Breakdown of unresolved (Pending or In-Progress) complaints by department.
                    </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] w-full">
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
                                    innerRadius={60}
                                    outerRadius={85}
                                    strokeWidth={5}
                                >
                                    {unresolvedByDept.map((entry) => (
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
                        <div className="flex h-[300px] w-full flex-col items-center justify-center text-center">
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
    </div>
  );
}

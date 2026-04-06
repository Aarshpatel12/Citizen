
"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { format } from "date-fns";


// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, FileText, Loader2, Clock, CalendarDays } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CitizenComplaintsTable } from "@/components/shared/citizen-complaints-table";

// Chart Components
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface UserProfile {
  fullName: string;
  email: string;
  district: string;
  role: string;
}

interface Complaint {
  id: string;
  applicationNumber: string;
  title: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  priority?: "High" | "Medium" | "Low";
  deadline?: string;
}

const departmentChartConfig = {
  complaints: {
    label: "Complaints",
  },
  Water: { label: "Water" },
  Electricity: { label: "Electricity" },
  Roads: { label: "Roads" },
  Sanitation: { label: "Sanitation" },
  "Health Department": { label: "Health" },
  "Education Department": { label: "Education" },
  "Transport Department": { label: "Transport" },
  "Revenue Department": { label: "Revenue" },
  "Public Works Department": { label: "PWD" },
  Other: { label: "Other" },
} satisfies ChartConfig;


const statusChartConfig = {
  complaints: {
    label: "Complaints",
  },
  Resolved: {
    label: "Resolved",
    color: "hsl(var(--chart-4))",
  },
  Pending: {
    label: "Pending",
    color: "hsl(var(--chart-5))",
  },
  "In-Progress": {
    label: "In-Progress",
    color: "hsl(var(--secondary))",
  },
  Rejected: {
    label: "Rejected",
    color: "hsl(var(--destructive))",
  },
} satisfies ChartConfig;


export default function CitizenDashboardPage() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!firebaseUser) {
       setLoading(false);
       return;
    }

    setLoading(true);
    let complaintsUnsubscribe: () => void;

    const profilePromise = getDoc(doc(db, "users", firebaseUser.uid)).then((docSnap) => {
      if (docSnap.exists()) {
        setUserProfile(docSnap.data() as UserProfile);
      }
    });

    const complaintsQuery = query(collection(db, "complaints"), where("userId", "==", firebaseUser.uid));
    complaintsUnsubscribe = onSnapshot(complaintsQuery, (snapshot) => {
        const userComplaints = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
        } as Complaint));
        setComplaints(userComplaints);
        
        // Wait until profile is also loaded.
        profilePromise.finally(() => {
            setLoading(false);
        });

    }, (error) => {
        console.error("Error fetching complaints:", error);
        setLoading(false);
    });

    return () => {
        if (complaintsUnsubscribe) {
            complaintsUnsubscribe();
        }
    };
  }, [firebaseUser]);

  const dashboardStats = useMemo(() => {
    if (complaints.length === 0) {
      return {
        activeRange: "N/A",
        avgResolutionTime: "N/A",
        totalComplaints: 0,
        openComplaints: 0,
      };
    }

    // Active Range
    const allDates = complaints.flatMap(c => [c.createdAt.toDate(), c.updatedAt.toDate()]);
    const minDate = new Date(Math.min(...allDates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...allDates.map(d => d.getTime())));
    const activeRange = `${format(minDate, "dd MMM")} - ${format(maxDate, "dd MMM")}`;

    // Avg Resolution Time
    const resolvedComplaints = complaints.filter(c => c.status === 'Resolved');
    let avgResolutionTime: string | number = "N/A";
    if (resolvedComplaints.length > 0) {
      const totalResolutionTime = resolvedComplaints.reduce((acc, c) => {
        const resolutionTime = c.updatedAt.toMillis() - c.createdAt.toMillis();
        return acc + resolutionTime;
      }, 0);
      const avgTimeInDays = totalResolutionTime / resolvedComplaints.length / (1000 * 60 * 60 * 24);
      avgResolutionTime = `${avgTimeInDays.toFixed(1)} Days`;
    }

    const totalComplaints = complaints.length;
    const openComplaints = complaints.filter(c => c.status === 'Pending' || c.status === 'In-Progress').length;

    return { activeRange, avgResolutionTime, totalComplaints, openComplaints };
  }, [complaints]);

  const departmentChartData = useMemo(() => {
    const complaintsByDept = complaints.reduce((acc, complaint) => {
      if (!acc[complaint.category]) {
        acc[complaint.category] = [];
      }
      acc[complaint.category].push(complaint);
      return acc;
    }, {} as Record<string, Complaint[]>);

    const now = new Date();

    return Object.entries(complaintsByDept).map(([name, deptComplaints]) => {
      let fill = "hsl(var(--chart-4))"; // Green by default (all issues resolved/closed)
      
      const hasPendingOrInProgress = deptComplaints.some(c => c.status === 'Pending' || c.status === 'In-Progress');
      const hasOverdue = deptComplaints.some(c => 
        (c.status === 'Pending' || c.status === 'In-Progress') && c.deadline && (new Date(c.deadline) < now)
      );

      if (hasOverdue) {
        fill = "hsl(var(--destructive))"; // Red for overdue
      } else if (hasPendingOrInProgress) {
        fill = "hsl(var(--chart-5))"; // Yellow for pending but not overdue
      }

      return {
        name,
        complaints: deptComplaints.length,
        fill,
      };
    });
  }, [complaints]);

  const statusChartData = useMemo(() => {
    const counts = complaints.reduce((acc, complaint) => {
      acc[complaint.status] = (acc[complaint.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(counts).map(([name, count]) => ({ name, complaints: count, fill: `var(--color-${name})` }));
  }, [complaints]);


  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
           <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-11 w-48 hidden sm:block" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
                <Card key={i}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <Skeleton className="h-4 w-[120px]" />
                        <Skeleton className="h-4 w-4" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-8 w-[40px] mb-1" />
                        <Skeleton className="h-3 w-[100px]" />
                    </CardContent>
                </Card>
            ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[250px] w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[250px] w-full" />
              </CardContent>
            </Card>
        </div>
         <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-48 w-full" />
            </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">My Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {userProfile?.fullName}</p>
        </div>
        <Button asChild size="lg" className="hidden sm:inline-flex">
          <Link href="/grievance/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Lodge New Complaint
          </Link>
        </Button>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
            <div className="p-2 bg-primary/10 rounded-md">
                <FileText className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold">{dashboardStats.totalComplaints}</div>
            <p className="text-xs text-muted-foreground">grievances lodged all time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Complaints</CardTitle>
            <div className="p-2 bg-chart-5/10 rounded-md">
                <Loader2 className="h-4 w-4 text-chart-5 animate-spin" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold">{dashboardStats.openComplaints}</div>
            <p className="text-xs text-muted-foreground">pending or in-progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Resolution Time</CardTitle>
            <div className="p-2 bg-chart-4/10 rounded-md">
                <Clock className="h-4 w-4 text-chart-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold">{dashboardStats.avgResolutionTime}</div>
            <p className="text-xs text-muted-foreground">for resolved complaints</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Range</CardTitle>
            <div className="p-2 bg-accent/10 rounded-md">
                <CalendarDays className="h-4 w-4 text-accent" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold">{dashboardStats.activeRange}</div>
            <p className="text-xs text-muted-foreground">of your complaint history</p>
          </CardContent>
        </Card>
      </div>

       <div className="grid gap-6 md:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>Complaints by Department</CardTitle>
                    <CardDescription>Breakdown of your grievances by assigned department.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={departmentChartConfig} className="h-[250px] w-full">
                        <BarChart data={departmentChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" />
                            <XAxis
                                dataKey="name"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => (departmentChartConfig[value as keyof typeof departmentChartConfig]?.label || value).substring(0, 10)}
                            />
                            <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                            <ChartTooltip
                                cursor={true}
                                content={<ChartTooltipContent indicator="dot" />}
                            />
                            <Bar dataKey="complaints" radius={[4, 4, 0, 0]}>
                                {departmentChartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Complaints by Status</CardTitle>
                    <CardDescription>Current status overview of all your lodged grievances.</CardDescription>
                </CardHeader>
                 <CardContent className="flex items-center justify-center">
                    <ChartContainer config={statusChartConfig} className="h-[250px] w-full max-w-[300px]">
                        <PieChart accessibilityLayer>
                            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                            <Pie data={statusChartData} dataKey="complaints" nameKey="name" innerRadius={60} strokeWidth={5} />
                            <ChartLegend content={<ChartLegendContent nameKey="name" />} />
                        </PieChart>
                    </ChartContainer>
                </CardContent>
            </Card>
       </div>

       <CitizenComplaintsTable />
    </div>
  );
}

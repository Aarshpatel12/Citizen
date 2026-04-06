
"use client";

import { useEffect, useState, useMemo } from "react";
import { onSnapshot, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceStrict } from "date-fns";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, BarChart2, Clock, AlertTriangle, Users, Tag } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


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
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  deadline?: string;
  tags?: string[];
}

interface UserProfile {
  uid: string;
  role: string;
  fullName: string;
  assignedDepartment?: string;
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
  "Re-assignment Requested": { label: "Re-assignment", color: "hsl(var(--chart-3))" }
} satisfies ChartConfig;


export default function AnalyticsPage() {
  const { toast } = useToast();
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedDept, setSelectedDept] = useState<string>("All");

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

  // Memoized list of unique departments for the selector
  const departments = useMemo(() => {
    const deptSet = new Set<string>();
    allComplaints.forEach(c => {
      if (c.category) deptSet.add(c.category);
    });
    return ["All", ...Array.from(deptSet).sort()];
  }, [allComplaints]);

  // Memoized filtered complaints based on selection
  const filteredComplaints = useMemo(() => {
    if (selectedDept === "All") {
      return allComplaints;
    }
    return allComplaints.filter(c => c.category === selectedDept);
  }, [allComplaints, selectedDept]);
  
  // Memoized calculation for department comparison (only for "All" view)
  const complaintsByDept = useMemo(() => {
    if (selectedDept !== "All") return [];
    const counts = allComplaints.reduce((acc, complaint) => {
      const category = complaint.category || "Other";
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({
      name,
      complaints: value,
    })).sort((a, b) => b.complaints - a.complaints);
  }, [allComplaints, selectedDept]);

  // Memoized calculation for status breakdown (for single department view)
  const statusBreakdownData = useMemo(() => {
    if (selectedDept === "All") return [];

    const counts = filteredComplaints.reduce((acc, complaint) => {
        acc[complaint.status] = (acc[complaint.status] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({
        name,
        complaints: value,
        fill: `var(--color-${name})`
    }));
  }, [filteredComplaints, selectedDept]);
  
  // Memoized calculation for tag breakdown (for single department view)
  const tagBreakdownData = useMemo(() => {
    if (selectedDept === 'All') return [];
    
    const tagCounts = filteredComplaints.reduce((acc, complaint) => {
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
  }, [filteredComplaints, selectedDept]);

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
    if (selectedDept === 'All' || !filteredComplaints.length) {
        return null;
    }

    // Avg Resolution Time
    const resolvedComplaints = filteredComplaints.filter(c => c.status === 'Resolved' && c.createdAt && c.updatedAt);
    let avgResolutionTime: string | number = "N/A";
    if (resolvedComplaints.length > 0) {
      const totalResolutionTime = resolvedComplaints.reduce((acc, c) => {
        const resolutionTime = c.updatedAt.toMillis() - c.createdAt.toMillis();
        return acc + resolutionTime;
      }, 0);
      avgResolutionTime = formatDistanceStrict(0, totalResolutionTime / resolvedComplaints.length, { unit: 'day' });
    }
    
    // Overdue Complaints
    const now = new Date();
    const overdueComplaints = filteredComplaints.filter(c => 
        (c.status === 'Pending' || c.status === 'In-Progress') && c.deadline && (new Date(c.deadline) < now)
    ).length;

    // Total Workforce (Admins + Sub-members)
    const totalWorkforce = allUsers.filter(u => 
        (u.role === 'dept_sub_member' || u.role === 'dept_admin') && u.assignedDepartment === selectedDept
    ).length;

    return { avgResolutionTime, overdueComplaints, totalWorkforce };
}, [selectedDept, filteredComplaints, allUsers]);


  return (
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
                ? 'Total number of grievances received by each department.'
                : `Key metrics and status breakdown for grievances in the ${selectedDept} department.`
              }
            </CardDescription>
          </div>
           <Select value={selectedDept} onValueChange={setSelectedDept}>
              <SelectTrigger className="w-full sm:w-[280px]">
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
                  <ChartContainer config={departmentChartConfig} className="h-[450px] w-full">
                    <BarChart
                      data={complaintsByDept}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                      accessibilityLayer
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
                      />
                      <XAxis type="number" dataKey="complaints" />
                      <ChartTooltip
                        cursor={true}
                        content={<ChartTooltipContent indicator="dot" />}
                      />
                      <Bar dataKey="complaints" fill="var(--color-complaints)" radius={[0, 4, 4, 0]} />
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
                filteredComplaints.length > 0 ? (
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
                                  <AlertTriangle className="h-4 w-4 text-destructive" />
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
                                <BarChart data={statusBreakdownData} accessibilityLayer>
                                  <CartesianGrid vertical={false} />
                                  <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} className="text-xs" />
                                  <YAxis type="number" dataKey="complaints" allowDecimals={false} />
                                  <ChartTooltip cursor={true} content={<ChartTooltipContent indicator="dot" />} />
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
                                      <Pie data={tagBreakdownData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={85} strokeWidth={5}>
                                          {tagBreakdownData.map((entry) => (
                                              <Cell key={`cell-${entry.name}`} fill={`var(--color-${entry.name})`} />
                                          ))}
                                      </Pie>
                                      <ChartLegend content={<ChartLegendContent nameKey="name" />} layout="vertical" align="right" verticalAlign="middle" />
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
                      <p className="text-xs text-muted-foreground">There is no data for the {selectedDept} department.</p>
                  </div>
                )
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


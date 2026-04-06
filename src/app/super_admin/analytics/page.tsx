"use client";

import { useEffect, useState, useMemo } from "react";
import { onSnapshot, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, BarChart2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


// Chart components
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

// Type definition for a complaint
interface Complaint {
  id: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested";
  createdAt: Timestamp;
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
  const [loadingData, setLoadingData] = useState(true);
  const [selectedDept, setSelectedDept] = useState<string>("All");

  // Data fetching for analytics
  useEffect(() => {
    setLoadingData(true);

    const complaintsUnsubscribe = onSnapshot(collection(db, "complaints"), (snapshot) => {
        const complaintsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Complaint);
        setAllComplaints(complaintsData);
        setLoadingData(false);
    }, (err) => {
        console.error("Error fetching complaints:", err);
        toast({variant: 'destructive', title: "Failed to load complaint data"});
        setLoadingData(false);
    });

    return () => {
        complaintsUnsubscribe();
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
                : `Status breakdown for all grievances in the ${selectedDept} department.`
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
          ) : selectedDept === 'All' ? (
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
          ) : ( // Render status breakdown chart
            statusBreakdownData.length > 0 ? (
              <ChartContainer config={statusChartConfig} className="h-[450px] w-full">
                 <BarChart
                  data={statusBreakdownData}
                  layout="horizontal"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  accessibilityLayer
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    className="text-xs"
                  />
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
            ) : (
              <div className="flex h-[450px] w-full flex-col items-center justify-center text-center">
                  <BarChart2 className="h-12 w-12 text-muted-foreground" />
                  <p className="mt-4 text-sm font-medium text-muted-foreground">No Complaints Found</p>
                  <p className="text-xs text-muted-foreground">There is no data for the {selectedDept} department.</p>
              </div>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}

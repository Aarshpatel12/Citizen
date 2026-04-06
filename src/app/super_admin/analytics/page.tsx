
"use client";

import { useEffect, useState, useMemo } from "react";
import { onSnapshot, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useToast } from "@/hooks/use-toast";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, BarChart2 } from "lucide-react";

// Chart components
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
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
  createdAt: Timestamp;
}

// Chart configuration
const departmentChartConfig = {
  complaints: {
    label: "Complaints",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

export default function AnalyticsPage() {
  const { toast } = useToast();
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [loadingData, setLoadingData] = useState(true);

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

  // Memoized calculation for complaints by department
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

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-muted-foreground" />
            <span>Departmental Workload Comparison</span>
          </CardTitle>
          <CardDescription>
            Total number of grievances received by each department.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingData ? (
            <div className="flex h-[450px] w-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : complaintsByDept.length > 0 ? (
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import React, { useEffect, useState, useMemo } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, orderBy, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { format } from "date-fns";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

// Icons
import { MoreHorizontal, Search, Filter, AlertTriangle, FileText, Trash2, Edit, ListFilter } from "lucide-react";

interface Complaint {
  id: string;
  applicationNumber: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  priority?: "High" | "Medium" | "Low";
}

const statusColors: Record<Complaint["status"], string> = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200",
  "In-Progress": "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200",
  Resolved: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200",
  Rejected: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200",
};

export function CitizenComplaintsTable() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [user, setUser] = useState<User | null>(null);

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
    const q = query(complaintsRef, where("userId", "==", user.uid), orderBy("createdAt", "desc"));

    const unsubscribeSnap = onSnapshot(q, (snapshot) => {
      const userComplaints = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Complaint));
      setComplaints(userComplaints);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching complaints: ", error);
      setIsLoading(false);
    });

    return () => unsubscribeSnap();
  }, [user]);

  const filteredComplaints = useMemo(() => {
    return complaints
      .filter((complaint) => {
        if (statusFilter === "All") return true;
        return complaint.status === statusFilter;
      })
      .filter((complaint) => {
        return complaint.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase());
      });
  }, [complaints, searchTerm, statusFilter]);

  const formatDate = (timestamp: Timestamp | Date) => {
    if (!timestamp) return 'N/A';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : timestamp;
    return format(date, "dd MMM, yyyy");
  };

  const renderSkeleton = () => (
    <TableRow>
      <TableCell colSpan={6}>
        <div className="space-y-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>My Grievances</CardTitle>
        <CardDescription>A list of all grievances you have lodged.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by Complaint No."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="ml-auto">
                <ListFilter className="mr-2 h-4 w-4" />
                Filter by Status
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
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Complaint No.</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submission Date</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                renderSkeleton()
              ) : filteredComplaints.length > 0 ? (
                filteredComplaints.map((complaint) => (
                  <TableRow key={complaint.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {complaint.priority === 'High' && <AlertTriangle className="h-4 w-4 text-destructive" />}
                        {complaint.applicationNumber}
                      </div>
                    </TableCell>
                    <TableCell>{complaint.category}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[complaint.status]}>
                        {complaint.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(complaint.createdAt)}</TableCell>
                    <TableCell>{formatDate(complaint.updatedAt)}</TableCell>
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
                          <DropdownMenuItem>
                            <FileText className="mr-2 h-4 w-4" />
                            <span>View Details</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={complaint.status !== 'Pending'}>
                            <Edit className="mr-2 h-4 w-4" />
                            <span>Edit</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No complaints found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

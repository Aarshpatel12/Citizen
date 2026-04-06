
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, collection, onSnapshot, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

// UI Components
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Users, Shield, FileText, CheckCircle, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";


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
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected";
}

export default function SuperAdminDashboard() {
  const router = useRouter();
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
  
  const deptAdmins = useMemo(() => {
    return allUsers.filter(user => user.role === 'dept_admin')
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [allUsers]);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };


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
        
        {/* Department Admin Management */}
        <Card>
            <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Department Admin Management</CardTitle>
                    <CardDescription>Create and manage accounts for nodal officers.</CardDescription>
                </div>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Create Dept. Admin
                </Button>
            </div>
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Assigned Department</TableHead>
                    <TableHead>Date Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {loadingData ? (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                        </TableCell>
                    </TableRow>
                ) : deptAdmins.length > 0 ? (
                    deptAdmins.map((admin) => (
                        <TableRow key={admin.uid}>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={(admin as any).photoURL} />
                                        <AvatarFallback>{getInitials(admin.fullName)}</AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium">{admin.fullName}</span>
                                </div>
                            </TableCell>
                            <TableCell>{admin.email}</TableCell>
                            <TableCell>
                                <Badge variant="secondary">{(admin as any).assignedDepartment || 'Not Assigned'}</Badge>
                            </TableCell>
                            <TableCell>{admin.createdAt ? admin.createdAt.toDate().toLocaleDateString() : 'N/A'}</TableCell>
                            <TableCell className="text-right">
                                <Button variant="outline" size="sm">Manage</Button>
                            </TableCell>
                        </TableRow>
                    ))
                ) : (
                        <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            No department admins found.
                        </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
    </div>
  );
}

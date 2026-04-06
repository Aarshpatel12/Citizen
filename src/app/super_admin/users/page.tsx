"use client";

import { useEffect, useState, useMemo } from "react";
import { onSnapshot, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { format } from "date-fns";

// UI Components
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Search, Users, Shield, User, Building } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CreateDeptAdminModal } from "@/components/shared/create-dept-admin-modal";

// Types
interface UserProfile {
  uid: string;
  role: "citizen" | "dept_admin" | "dept_sub_member" | "super_admin";
  fullName: string;
  email: string;
  district?: string;
  assignedDepartment?: string;
  createdAt: Timestamp;
}

const roleBadges: Record<UserProfile["role"], string> = {
    super_admin: "bg-destructive text-destructive-foreground",
    dept_admin: "bg-primary text-primary-foreground",
    dept_sub_member: "bg-secondary text-secondary-foreground",
    citizen: "bg-muted text-muted-foreground",
}

const roleIcons: Record<UserProfile["role"], React.ElementType> = {
    super_admin: Shield,
    dept_admin: Building,
    dept_sub_member: User,
    citizen: User,
}

export default function UserManagementPage() {
  const { toast } = useToast();
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    setLoadingData(true);
    const usersUnsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
        const usersData = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id }) as UserProfile);
        setAllUsers(usersData.sort((a,b) => b.createdAt.toMillis() - a.createdAt.toMillis()));
        setLoadingData(false);
    }, (err) => {
        console.error("Error fetching users:", err);
        toast({ variant: 'destructive', title: "Failed to load users" });
        setLoadingData(false);
    });

    return () => usersUnsubscribe();
  }, [toast]);

  const filteredUsers = useMemo(() => {
    return allUsers.filter(user => {
      const term = searchTerm.toLowerCase();
      const matchesSearch = user.fullName.toLowerCase().includes(term) ||
                            user.email.toLowerCase().includes(term) ||
                            (user.assignedDepartment && user.assignedDepartment.toLowerCase().includes(term)) ||
                            (user.district && user.district.toLowerCase().includes(term));
      
      if (!matchesSearch) return false;

      if (activeTab === "all") return true;
      return user.role === activeTab;
    });
  }, [allUsers, searchTerm, activeTab]);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };
  
  const renderTable = (users: UserProfile[]) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Details</TableHead>
          <TableHead>Date Joined</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loadingData ? (
          [...Array(5)].map((_, i) => (
            <TableRow key={i}>
              <TableCell colSpan={5} className="py-2"><Skeleton className="h-8 w-full" /></TableCell>
            </TableRow>
          ))
        ) : users.length > 0 ? (
          users.map((user) => {
            const RoleIcon = roleIcons[user.role] || User;
            return (
                <TableRow key={user.uid}>
                    <TableCell>
                        <div className="flex items-center gap-3">
                            <Avatar>
                                <AvatarImage src={(user as any).photoURL} />
                                <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{user.fullName}</span>
                        </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                        <Badge className={roleBadges[user.role]}>
                            <RoleIcon className="mr-1.5 h-3 w-3" />
                            {user.role.replace(/_/g, ' ')}
                        </Badge>
                    </TableCell>
                    <TableCell>
                        <Badge variant="outline">
                            {user.role === 'citizen' ? user.district : user.assignedDepartment || 'N/A'}
                        </Badge>
                    </TableCell>
                    <TableCell>{user.createdAt ? format(user.createdAt.toDate(), "dd MMM, yyyy") : 'N/A'}</TableCell>
                </TableRow>
            )
          })
        ) : (
          <TableRow>
            <TableCell colSpan={5} className="h-24 text-center">
              No users match your criteria.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <CardTitle>User Management</CardTitle>
                            <CardDescription>View, filter, and manage all users on the platform.</CardDescription>
                        </div>
                         <div className="flex w-full sm:w-auto items-center gap-2">
                             <CreateDeptAdminModal />
                         </div>
                    </div>
                     <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-4">
                        <TabsList>
                            <TabsTrigger value="all"><Users className="mr-2 h-4 w-4" />All</TabsTrigger>
                            <TabsTrigger value="dept_admin"><Building className="mr-2 h-4 w-4" />Dept Admins</TabsTrigger>
                            <TabsTrigger value="dept_sub_member"><User className="mr-2 h-4 w-4" />Dept Members</TabsTrigger>
                            <TabsTrigger value="citizen"><User className="mr-2 h-4 w-4" />Citizens</TabsTrigger>
                            <TabsTrigger value="super_admin"><Shield className="mr-2 h-4 w-4" />Super Admins</TabsTrigger>
                        </TabsList>
                         <div className="relative w-full sm:max-w-xs">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by name, email, etc..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-8"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        {renderTable(filteredUsers)}
                    </div>
                </CardContent>
            </Card>
        </Tabs>
    </div>
  );
}

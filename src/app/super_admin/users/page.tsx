
"use client";

import { useEffect, useState, useMemo, useTransition } from "react";
import { onSnapshot, collection, Timestamp, doc, updateDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase/client";
import { sendPasswordResetEmail } from "firebase/auth";

// UI Components
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Users, Shield, User, Building, MoreHorizontal, Loader2, KeyRound, UserX, UserCheck, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CreateDeptAdminModal } from "@/components/shared/create-dept-admin-modal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

// Types
interface UserProfile {
  uid: string;
  role: "citizen" | "dept_admin" | "dept_sub_member" | "super_admin";
  fullName: string;
  email: string;
  district?: string;
  assignedDepartment?: string;
  createdAt: Timestamp;
  disabled?: boolean;
}

function ManageUserDialog({ user, isOpen, onOpenChange, onUpdate }: { user: UserProfile | null, isOpen: boolean, onOpenChange: (open: boolean) => void, onUpdate: () => void }) {
    const { toast } = useToast();
    const [isSubmitting, startTransition] = useTransition();

    if (!user) return null;

    const handleSendPasswordReset = () => {
        startTransition(async () => {
            try {
                await sendPasswordResetEmail(auth, user.email);
                toast({
                    title: "Password Reset Email Sent",
                    description: `An email has been sent to ${user.email} with instructions to reset their password.`,
                });
            } catch (error: any) {
                console.error("Error sending password reset email:", error);
                toast({
                    variant: "destructive",
                    title: "Failed to Send Email",
                    description: error.message,
                });
            }
        });
    };

    const handleToggleSuspend = () => {
        startTransition(async () => {
            try {
                const userRef = doc(db, "users", user.uid);
                await updateDoc(userRef, {
                    disabled: !user.disabled,
                });
                toast({
                    title: `Account ${user.disabled ? "Re-activated" : "Suspended"}`,
                    description: `${user.fullName}'s account has been ${user.disabled ? "re-activated" : "suspended"}.`,
                });
                onUpdate();
                onOpenChange(false);
            } catch (error: any) {
                console.error("Error updating user status:", error);
                toast({
                    variant: "destructive",
                    title: "Update Failed",
                    description: error.message,
                });
            }
        });
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Manage: {user.fullName}</DialogTitle>
                    <DialogDescription>
                        {user.email} - <Badge variant="secondary">{user.role.replace('_', ' ')}</Badge>
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-6">
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Account & Security</h3>
                        <div className="space-y-3">
                           <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <p className="font-medium">Reset Password</p>
                                    <p className="text-sm text-muted-foreground">Send a password reset link to the user's email.</p>
                                </div>
                                <Button onClick={handleSendPasswordReset} disabled={isSubmitting}>
                                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
                                    Send Email
                                </Button>
                           </div>
                           <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <p className="font-medium">Two-Factor Authentication</p>
                                    <p className="text-sm text-muted-foreground">Reset 2FA if the user loses their device.</p>
                                </div>
                                <Button disabled>
                                    <ShieldCheck className="mr-2 h-4 w-4" />
                                    Reset 2FA
                                </Button>
                           </div>
                        </div>
                    </div>
                    <Separator />
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-destructive">Danger Zone</h3>
                        <Alert variant="destructive">
                            <UserX className="h-4 w-4" />
                            <AlertTitle>Suspend Account</AlertTitle>
                            <AlertDescription>
                                Suspending an account will immediately revoke the user's access to the portal. Their data will be preserved.
                            </AlertDescription>
                            <Button
                                variant={user.disabled ? "outline" : "destructive"}
                                className="mt-4 w-full"
                                onClick={handleToggleSuspend}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (
                                    user.disabled ? <UserCheck className="mr-2 h-4 w-4" /> : <UserX className="mr-2 h-4 w-4" />
                                )}
                                {user.disabled ? 'Re-activate Account' : 'Suspend Account'}
                            </Button>
                        </Alert>
                    </div>
                </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


export default function UserManagementPage() {
  const { toast } = useToast();
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("dept_admin");
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  const fetchUsers = () => {
    setLoadingData(true);
    const usersUnsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
        const usersData = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id }) as UserProfile);
        setAllUsers(usersData.sort((a,b) => {
            if (a.createdAt && b.createdAt) {
                return b.createdAt.toMillis() - a.createdAt.toMillis();
            }
            return 0;
        }));
        setLoadingData(false);
    }, (err) => {
        console.error("Error fetching users:", err);
        toast({ variant: 'destructive', title: "Failed to load users" });
        setLoadingData(false);
    });

    return usersUnsubscribe;
  }

  useEffect(() => {
    const unsubscribe = fetchUsers();
    return () => unsubscribe();
  }, [toast]);

  const handleManageClick = (user: UserProfile) => {
    setSelectedUser(user);
    setIsManageModalOpen(true);
  };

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
     <div className="overflow-x-auto">
        <Table>
        <TableHeader>
            <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Assignment</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Date Joined</TableHead>
            <TableHead className="text-right">Actions</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {loadingData ? (
            [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                <TableCell colSpan={6} className="py-2"><Skeleton className="h-12 w-full" /></TableCell>
                </TableRow>
            ))
            ) : users.length > 0 ? (
            users.map((user) => {
                return (
                    <TableRow key={user.uid} className={user.disabled ? "bg-muted/50 text-muted-foreground" : ""}>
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
                            {user.assignedDepartment ? (
                                <Badge variant="outline">{user.assignedDepartment}</Badge>
                            ) : (
                                <span className="text-muted-foreground">{user.district || 'N/A'}</span>
                            )}
                        </TableCell>
                        <TableCell>
                            <Badge variant={user.disabled ? "destructive" : "default"}>
                                {user.disabled ? "Suspended" : "Active"}
                            </Badge>
                        </TableCell>
                        <TableCell>{user.createdAt ? user.createdAt.toDate().toLocaleDateString() : 'N/A'}</TableCell>
                        <TableCell className="text-right">
                        <Button variant="ghost" onClick={() => handleManageClick(user)}>Manage</Button>
                        </TableCell>
                    </TableRow>
                )
            })
            ) : (
            <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                No users match your criteria.
                </TableCell>
            </TableRow>
            )}
        </TableBody>
        </Table>
    </div>
  );

    const titles = {
        all: { title: "All Users", description: "View and manage all users on the platform." },
        dept_admin: { title: "Department Admin Management", description: "Create and manage accounts for nodal officers." },
        dept_sub_member: { title: "Department Members", description: "View all department sub-members." },
        citizen: { title: "Citizen Accounts", description: "View all registered citizen users." },
        super_admin: { title: "Super Admins", description: "View all super administrators." },
    };

  return (
    <div className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <CardTitle>{titles[activeTab as keyof typeof titles]?.title || 'User Management'}</CardTitle>
                            <CardDescription>{titles[activeTab as keyof typeof titles]?.description || 'View and manage users.'}</CardDescription>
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
                    <TabsContent value="all" className="m-0">{renderTable(filteredUsers)}</TabsContent>
                    <TabsContent value="dept_admin" className="m-0">{renderTable(filteredUsers)}</TabsContent>
                    <TabsContent value="dept_sub_member" className="m-0">{renderTable(filteredUsers)}</TabsContent>
                    <TabsContent value="citizen" className="m-0">{renderTable(filteredUsers)}</TabsContent>
                    <TabsContent value="super_admin" className="m-0">{renderTable(filteredUsers)}</TabsContent>
                </CardContent>
            </Card>
        </Tabs>
        <ManageUserDialog user={selectedUser} isOpen={isManageModalOpen} onOpenChange={setIsManageModalOpen} onUpdate={fetchUsers} />
    </div>
  );
}

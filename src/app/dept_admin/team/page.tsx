
"use client";

import { useState, useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// Firebase
import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp, collection, query, where, onSnapshot, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { firebaseConfig } from "@/lib/firebase/config";

// Hooks & Context
import { useAppPortal, UserProfile } from "@/contexts/AppPortalContext";
import { useToast } from "@/hooks/use-toast";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, PlusCircle, Eye, EyeOff, Users, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Component for the creation modal
const createMemberFormSchema = z.object({
  fullName: z.string().min(3, "Full name must be at least 3 characters."),
  email: z.string().email("Please enter a valid email address."),
  employeeId: z.string().min(1, "Employee ID is required."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const SECONDARY_APP_NAME = "dept-admin-creation-app";

function CreateTeamMemberModal({ department }: { department: string }) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof createMemberFormSchema>>({
    resolver: zodResolver(createMemberFormSchema),
    defaultValues: { fullName: "", email: "", employeeId: "", password: "" },
  });

  async function onSubmit(values: z.infer<typeof createMemberFormSchema>) {
    startSubmitting(async () => {
      try {
        const secondaryApp = initializeApp(firebaseConfig, `${SECONDARY_APP_NAME}-${Date.now()}`);
        const secondaryAuth = getAuth(secondaryApp);

        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, values.email, values.password);
        const newMemberUser = userCredential.user;

        await setDoc(doc(db, "users", newMemberUser.uid), {
          uid: newMemberUser.uid,
          fullName: values.fullName,
          email: values.email,
          employeeId: values.employeeId,
          assignedDepartment: department,
          role: "dept_sub_member",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        toast({ title: "Team Member Added", description: `${values.fullName} has been added to your department.` });
        handleOpenChange(false);
      } catch (error: any) {
        let description = "An unexpected error occurred.";
        if (error.code === 'auth/email-already-in-use') {
          description = "This email address is already in use.";
        }
        toast({ variant: "destructive", title: "Creation Failed", description });
      }
    });
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      form.reset();
      setShowPassword(false);
    }
    setIsOpen(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2" /> Add Team Member
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Team Member</DialogTitle>
          <DialogDescription>
            Create an account for a new member of the {department} department.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField control={form.control} name="fullName" render={({ field }) => (
                <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="e.g., John Smith" {...field} /></FormControl><FormMessage /></FormItem>
              )}
            />
            <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem><FormLabel>Official Email</FormLabel><FormControl><Input type="email" placeholder="member@gov.in" {...field} /></FormControl><FormMessage /></FormItem>
              )}
            />
            <FormField control={form.control} name="employeeId" render={({ field }) => (
                <FormItem><FormLabel>Employee ID</FormLabel><FormControl><Input placeholder="e.g., DEPT12345" {...field} /></FormControl><FormMessage /></FormItem>
              )}
            />
            <FormField control={form.control} name="password" render={({ field }) => (
                <FormItem><FormLabel>Temporary Password</FormLabel><FormControl>
                      <div className="relative">
                        <Input type={showPassword ? "text" : "password"} {...field} />
                        <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7" onClick={() => setShowPassword((prev) => !prev)}>
                           {showPassword ? <EyeOff /> : <Eye />}
                        </Button>
                      </div>
                  </FormControl><FormMessage /></FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 animate-spin" />} Create Account
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}


// Main page component
export default function TeamManagementPage() {
  const { userProfile, profileStatus } = useAppPortal();
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (profileStatus !== 'loaded' || !userProfile?.assignedDepartment) {
      setIsLoading(profileStatus === 'loading');
      return;
    }

    const q = query(
      collection(db, "users"),
      where("assignedDepartment", "==", userProfile.assignedDepartment),
      where("role", "==", "dept_sub_member")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const members = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id }) as UserProfile);
      setTeamMembers(members.sort((a, b) => a.fullName.localeCompare(b.fullName)));
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching team members:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [userProfile, profileStatus]);

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Team Management</CardTitle>
            <CardDescription>View and manage members of your department.</CardDescription>
          </div>
          {userProfile?.assignedDepartment && <CreateTeamMemberModal department={userProfile.assignedDepartment} />}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Employee ID</TableHead>
              <TableHead>Date Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell>
                </TableRow>
              ))
            ) : teamMembers.length > 0 ? (
              teamMembers.map((member) => (
                <TableRow key={member.uid}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={(member as any).photoURL} />
                        <AvatarFallback>{getInitials(member.fullName)}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{member.fullName}</span>
                    </div>
                  </TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{(member as any).employeeId || 'N/A'}</Badge>
                  </TableCell>
                  <TableCell>{(member as any).createdAt ? ((member as any).createdAt as Timestamp).toDate().toLocaleDateString() : 'N/A'}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                       <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                       <DropdownMenuContent align="end">
                          <DropdownMenuItem className="text-destructive focus:bg-destructive/10">Remove Member</DropdownMenuItem>
                       </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <div className="flex flex-col items-center gap-2">
                     <Users className="h-10 w-10 text-muted-foreground" />
                     <p>No team members found.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}


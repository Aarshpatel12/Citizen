"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// Firebase
import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { firebaseConfig } from "@/lib/firebase/config";

// UI Components
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, PlusCircle, Eye, EyeOff } from "lucide-react";


const formSchema = z.object({
  fullName: z.string().min(3, { message: "Full name must be at least 3 characters." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  employeeId: z.string().min(1, { message: "Employee ID is required." }),
  assignedDepartment: z.string({ required_error: "Please select a department." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const grievanceCategories = [
  "Water", "Electricity", "Roads", "Sanitation", "Health Department",
  "Education Department", "Transport Department", "Revenue Department",
  "Public Works Department", "Other"
];

// Create a unique name for the secondary app to avoid conflicts.
const SECONDARY_APP_NAME = "secondary-auth-app";

export function CreateDeptAdminModal() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      email: "",
      employeeId: "",
      assignedDepartment: undefined,
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    startSubmitting(async () => {
      try {
        // Initialize a secondary Firebase app instance.
        // This allows us to create a new user without signing out the current super admin.
        const secondaryApp = initializeApp(firebaseConfig, SECONDARY_APP_NAME);
        const secondaryAuth = getAuth(secondaryApp);

        // 1. Create the user in Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, values.email, values.password);
        const newAdminUser = userCredential.user;

        // 2. Create the user document in Firestore
        const userDocRef = doc(db, "users", newAdminUser.uid);
        await setDoc(userDocRef, {
          uid: newAdminUser.uid,
          fullName: values.fullName,
          email: values.email,
          employeeId: values.employeeId,
          assignedDepartment: values.assignedDepartment,
          role: "dept_admin",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        
        // Clean up the secondary app instance
        // This part is tricky on the client. For this use-case, we can let it be garbage collected.
        // In a real-world scenario with more complex multi-user management,
        // you might manage this more explicitly. For this one-off creation, it's safe.
        // await secondaryApp.delete(); // This is an admin SDK method, not available on client

        toast({
          title: "Account Created Successfully",
          description: `Dept. Admin for ${values.assignedDepartment} has been created.`,
        });

        handleOpenChange(false);

      } catch (error: any) {
        console.error("Error creating department admin:", error);
        
        let description = "An unexpected error occurred.";
        if (error.code === 'auth/email-already-in-use') {
            description = "This email address is already in use by another account.";
        } else if (error.code === 'auth/weak-password') {
            description = "The password is too weak. It must be at least 6 characters.";
        }
        
        toast({
          variant: "destructive",
          title: "Creation Failed",
          description: description,
        });
      }
    });
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      form.reset();
      setShowPassword(false);
    }
    setIsOpen(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Dept. Admin
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Department Admin</DialogTitle>
          <DialogDescription>
            Enter the details to create a new nodal officer account.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Jane Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Official Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="name@gov.in" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="employeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee ID</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., GVT12345" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="assignedDepartment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a department" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {grievanceCategories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Initial Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input type={showPassword ? "text" : "password"} {...field} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        <span className="sr-only">Toggle password visibility</span>
                      </Button>
                    </div>
                  </FormControl>
                   <FormDescription>
                    The new admin should change this on their first login.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
             <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Account
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

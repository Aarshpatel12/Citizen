"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogoOfIndia } from "@/components/icons/logo-of-india";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

type Role = "citizen" | "department" | "admin";

export default function LoginPage() {
  const [role, setRole] = useState<Role>("citizen");

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md">
        <Tabs defaultValue="citizen" onValueChange={(value) => setRole(value as Role)} className="w-full">
          <div className="text-center mb-6">
             <Link href="/" className="inline-flex items-center gap-3">
              <LogoOfIndia className="h-12 w-12 text-primary" />
              <div>
                <h1 className="font-headline text-2xl font-bold leading-tight">CivicConnect Portal</h1>
                <p className="text-sm text-muted-foreground">Ministry of Public Grievances</p>
              </div>
            </Link>
          </div>
          <Card className="shadow-2xl">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="citizen">Citizen</TabsTrigger>
                <TabsTrigger value="department">Department</TabsTrigger>
                <TabsTrigger value="admin">Admin</TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent>
               <CardDescription className="text-center pt-6">
                  Sign in to your {role} account.
                </CardDescription>
              <TabsContent value="citizen" className="m-0">
                <LoginForm />
              </TabsContent>
              <TabsContent value="department" className="m-0">
                <LoginForm />
              </TabsContent>
              <TabsContent value="admin" className="m-0">
                <LoginForm />
              </TabsContent>
            </CardContent>
            {role === "citizen" && (
              <CardFooter className="flex-col items-center gap-4">
                <div className="text-sm text-muted-foreground">
                    Don't have an account?{" "}
                    <Link href="/register" className="font-medium text-primary hover:underline">
                      Register Now
                    </Link>
                </div>
              </CardFooter>
            )}
          </Card>
        </Tabs>
      </div>
    </div>
  );
}

function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("username") as string;
    const password = formData.get("password") as string;

    if (!email.includes('@')) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: "Please enter a valid email address.",
      });
      setIsLoading(false);
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const userRole = userData.role;

        toast({
          title: "Login Successful!",
          description: "Redirecting to your dashboard...",
        });

        if (userRole === 'citizen') {
          router.push('/citizen/dashboard');
        } else if (userRole === 'department') {
          router.push('/department/dashboard');
        } else if (userRole === 'admin') {
          router.push('/admin/dashboard');
        } else {
          // Default redirect if role is not recognized
          router.push('/');
        }
      } else {
         toast({
          variant: "destructive",
          title: "Login Failed",
          description: "User profile not found in database. Please contact support.",
        });
        await signOut(auth);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: "Invalid email or password. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="space-y-4 pt-6" onSubmit={handleLogin}>
      <div className="space-y-2">
        <Label htmlFor="username">Email Address</Label>
        <Input name="username" id="username" placeholder="name@example.com" required />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link href="#" className="text-sm font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            name="password"
            id="password"
            type={showPassword ? "text" : "password"}
            required
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute inset-y-0 right-0 h-full w-auto px-3 py-2 text-muted-foreground"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? <EyeOff /> : <Eye />}
            <span className="sr-only">
              {showPassword ? "Hide password" : "Show password"}
            </span>
          </Button>
        </div>
      </div>
      <Button type="submit" className="w-full !mt-6" disabled={isLoading}>
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Login
      </Button>
    </form>
  );
}

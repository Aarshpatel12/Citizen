"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase/client";
import { 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut, 
  setPersistence, 
  browserLocalPersistence,
  sendPasswordResetEmail
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogoOfIndia } from "@/components/icons/logo-of-india";
import { Eye, EyeOff, Loader2, User, Building, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Role = "citizen" | "dept_admin" | "super_admin";

export default function LoginPage() {
  const [role, setRole] = useState<Role>("citizen");
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const checkUser = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const redirectUrl = `/${userData.role}/dashboard`;
            router.replace(redirectUrl);
            return;
          }
        } catch (e) {
          console.error("Auth check failed", e);
        }
      }
      setIsVerifying(false);
    });
    return () => {
      checkUser();
    };
  }, [router]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    
    try {
      await setPersistence(auth, browserLocalPersistence);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        if (userData.role !== role) {
          toast({
            variant: "destructive",
            title: "Wrong Portal",
            description: `This account is a ${userData.role}. Please use the correct tab.`,
          });
          await signOut(auth);
          setIsLoading(false);
          return;
        }

        toast({ title: "Login Successful", description: "Taking you to your dashboard..." });
        
        const redirectUrl = `/${userData.role}/dashboard`;
        router.push(redirectUrl);

      } else {
        throw new Error("No database profile found for this user.");
      }
    } catch (error: any) {
      console.error("Login error:", error);
      let description = "An unexpected error occurred. Please try again.";

      if (error.code === 'auth/invalid-credential') {
        description = "Incorrect email or password. Please double-check your credentials and try again.";
      } else if (error.code === 'auth/network-request-failed') {
        description = "There was a network issue. Please check your internet connection and try again.";
      }
      
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: description,
      });
      setIsLoading(false);
    }
  };
  
  const handlePasswordReset = async () => {
    if (!forgotEmail) {
      toast({
        variant: "destructive",
        title: "Email Required",
        description: "Please enter your email address.",
      });
      return;
    }
    setIsSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, forgotEmail);
      toast({
        title: "Password Reset Email Sent",
        description: `If an account exists for ${forgotEmail}, an email with instructions has been sent.`,
      });
      setIsForgotModalOpen(false);
      setForgotEmail("");
    } catch (error: any) {
      console.error("Password reset error:", error);
      toast({
        variant: "destructive",
        title: "Error Sending Email",
        description: "Could not send password reset email. Please check the address and try again.",
      });
    } finally {
      setIsSendingReset(false);
    }
  };

  if (isVerifying) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium animate-pulse">Securing Connection...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md animate-in fade-in zoom-in duration-300">
        <Tabs defaultValue="citizen" onValueChange={(v) => setRole(v as Role)} className="w-full">
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-3">
              <LogoOfIndia className="h-12 w-12" />
              <div className="text-left border-l pl-3 border-primary/20">
                <h1 className="text-2xl font-bold tracking-tight">CivicConnect</h1>
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Government of India</p>
              </div>
            </Link>
          </div>

          <Card className="border-none shadow-xl ring-1 ring-black/5">
            <CardHeader className="space-y-1">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="citizen" className="gap-2">
                  <User className="h-4 w-4" />
                  Citizen
                </TabsTrigger>
                <TabsTrigger value="dept_admin" className="gap-2">
                  <Building className="h-4 w-4" />
                  Dept. Admin
                </TabsTrigger>
                <TabsTrigger value="super_admin" className="gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Super Admin
                </TabsTrigger>
              </TabsList>
              <CardTitle className="text-xl text-center">Portal Login</CardTitle>
              <CardDescription className="text-center italic">
                Authorized access for {role.replace('_', ' ')} accounts only
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" placeholder="name@example.com" required />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Dialog open={isForgotModalOpen} onOpenChange={setIsForgotModalOpen}>
                      <DialogTrigger asChild>
                        <Button variant="link" type="button" className="text-xs p-0 h-auto">Forgot?</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reset Your Password</DialogTitle>
                          <DialogDescription>
                            Enter your registered email address below. We'll send you a link to reset your password.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="forgot-email" className="text-right">
                              Email
                            </Label>
                            <Input
                              id="forgot-email"
                              type="email"
                              value={forgotEmail}
                              onChange={(e) => setForgotEmail(e.target.value)}
                              className="col-span-3"
                              placeholder="name@example.com"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isSendingReset}>
                              Cancel
                            </Button>
                          </DialogClose>
                          <Button type="button" onClick={handlePasswordReset} disabled={isSendingReset}>
                            {isSendingReset && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Send Reset Link
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="relative">
                    <Input
                      id="password" 
                      name="password" 
                      type={showPassword ? "text" : "password"} 
                      required 
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <Button type="submit" className="w-full h-11" disabled={isLoading}>
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Sign In to Dashboard"}
                </Button>
              </form>
            </CardContent>
            {role === "citizen" && (
              <CardFooter className="border-t bg-muted/20 flex justify-center py-4">
                <p className="text-sm text-muted-foreground">
                  New to portal? <Link href="/register" className="text-primary font-semibold hover:underline">Register Here</Link>
                </p>
              </CardFooter>
            )}
          </Card>
        </Tabs>
      </div>
    </div>
  );
}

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
  browserLocalPersistence 
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogoOfIndia } from "@/components/icons/logo-of-india";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Role = "citizen" | "department" | "admin";

export default function LoginPage() {
  const [role, setRole] = useState<Role>("citizen");
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  
  const router = useRouter();
  const { toast } = useToast();

  // 1. PERSISTENCE CHECK: Ensure user stays logged in after refresh
  useEffect(() => {
    console.log("[Login Page] Setting up onAuthStateChanged listener.");
    const checkUser = onAuthStateChanged(auth, async (user) => {
      console.log("[Login Page] onAuthStateChanged triggered.");
      if (user) {
        console.log("[Login Page] User is already logged in, checking role and redirecting. UID:", user.uid);
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const redirectUrl = `/${userData.role}/dashboard`;
            console.log(`[Login Page] Existing user found. Redirecting to ${redirectUrl}`);
            router.replace(redirectUrl);
            return;
          }
        } catch (e) {
          console.error("[Login Page] Auth check failed", e);
        }
      }
      console.log("[Login Page] User is not logged in or profile check failed. Showing login form.");
      setIsVerifying(false);
    });
    return () => {
      console.log("[Login Page] Cleaning up onAuthStateChanged listener.");
      checkUser();
    };
  }, [router]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    
    console.log("[Login Page] Attempting to sign in with email:", email);

    try {
      // 2. FORCE BROWSER PERSISTENCE (Crucial for Next.js)
      await setPersistence(auth, browserLocalPersistence);
      console.log("[Login Page] Firebase persistence set to 'local'.");

      // 3. SIGN IN
      console.log("[Login Page] Calling signInWithEmailAndPassword...");
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log("[Login Page] Sign-in successful. User UID:", userCredential.user.uid);
      
      // 4. GET ROLE & VERIFY
      console.log("[Login Page] Fetching user profile from Firestore...");
      const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        console.log("[Login Page] User profile found:", userData);
        
        if (userData.role !== role) {
          console.error(`[Login Page] Role mismatch. Expected: ${role}, Found: ${userData.role}`);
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
        console.log(`[Login Page] Redirecting to: ${redirectUrl}`);

        // Using router.push instead of timeout, as onAuthStateChanged should handle it
        router.push(redirectUrl);

      } else {
        console.error("[Login Page] Firestore document not found for user:", userCredential.user.uid);
        throw new Error("No database profile found for this user.");
      }
    } catch (error: any) {
      console.error("[Login Page] Login error:", error);
      toast({
        variant: "destructive",
        title: "Login Error",
        description: error.message || "Invalid credentials.",
      });
      setIsLoading(false);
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
                <TabsTrigger value="citizen">Citizen</TabsTrigger>
                <TabsTrigger value="department">Official</TabsTrigger>
                <TabsTrigger value="admin">Admin</TabsTrigger>
              </TabsList>
              <CardTitle className="text-xl text-center">Portal Login</CardTitle>
              <CardDescription className="text-center italic">
                Authorized access for {role} accounts only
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
                    <button type="button" className="text-xs text-primary hover:underline">Forgot?</button>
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

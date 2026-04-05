"use client";

import Link from "next/link";
import { useState } from "react";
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
import { Eye, EyeOff } from "lucide-react";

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
            <CardContent className="pt-0">
               <CardDescription className="text-center mb-6">
                  Login as a {role}. Please select your login method.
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
  const [loginMethod, setLoginMethod] = useState("email");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Tabs defaultValue="email" onValueChange={setLoginMethod} className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="email">Email & Password</TabsTrigger>
        <TabsTrigger value="mobile">Mobile & OTP</TabsTrigger>
      </TabsList>
      <div className="pt-6">
        <TabsContent value="email" className="m-0">
          <form className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="name@example.com" required />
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
            <Button type="submit" className="w-full !mt-6">
              Login with Email
            </Button>
          </form>
        </TabsContent>
        <TabsContent value="mobile" className="m-0">
          <form className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input id="mobile" type="tel" placeholder="9876543210" required />
            </div>
            <Button type="button" className="w-full" variant="secondary">
              Send OTP
            </Button>
            <div className="space-y-2">
              <Label htmlFor="otp">Enter OTP</Label>
              <Input id="otp" type="text" placeholder="123456" />
            </div>
            <Button type="submit" className="w-full">
              Login with OTP
            </Button>
          </form>
        </TabsContent>
      </div>
    </Tabs>
  );
}

"use client";

import Link from "next/link";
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
import { LogoOfIndia } from "@/components/icons/logo-of-india";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function RegisterPage() {
  // A mock list of districts for the dropdown. In a real app, this would come from an API.
  const districts = ["Delhi", "Mumbai", "Bengaluru", "Chennai", "Kolkata", "Hyderabad", "Pune", "Ludhiana"];

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-muted/40 py-12 px-4">
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader className="text-center">
           <Link href="/" className="inline-flex justify-center items-center gap-3 mb-4">
              <LogoOfIndia className="h-10 w-10 text-primary" />
              <h1 className="font-headline text-2xl font-bold leading-tight">CivicConnect Portal</h1>
            </Link>
          <CardTitle className="text-3xl font-headline">Citizen Registration</CardTitle>
          <CardDescription>
            Create your account to start lodging and tracking grievances.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" placeholder="John Doe" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" placeholder="m@example.com" required />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input id="mobile" type="tel" placeholder="9876543210" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="aadhaar">Aadhaar / ID No. (Optional)</Label>
                <Input id="aadhaar" placeholder="XXXX XXXX XXXX" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="district">District/City</Label>
              <Select>
                <SelectTrigger id="district">
                  <SelectValue placeholder="Select your district/city" />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Full Address</Label>
              <Textarea id="address" placeholder="Enter your full street address, including pincode" required />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <Input id="confirm-password" type="password" required />
                </div>
            </div>
            <Button type="submit" className="w-full !mt-6" size="lg">
              Create Account
            </Button>
          </form>
        </CardContent>
        <CardFooter>
          <p className="w-full text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Login
            </Link>
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}

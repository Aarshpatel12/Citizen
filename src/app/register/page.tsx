// "use client";

// import Link from "next/link";
// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import { Button } from "@/components/ui/button";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardFooter,
//   CardHeader,
//   CardTitle,
// } from "@/components/ui/card";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { LogoOfIndia } from "@/components/icons/logo-of-india";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { Textarea } from "@/components/ui/textarea";
// import { Eye, EyeOff, Loader2 } from "lucide-react";
// import { useToast } from "@/hooks/use-toast";
// import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
// import { doc, setDoc } from "firebase/firestore";
// import { auth, db } from "@/lib/firebase/client";
// import { firebaseConfig } from "@/lib/firebase/config";

// export default function RegisterPage() {
//   const router = useRouter();
//   const { toast } = useToast();
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);
//   const [district, setDistrict] = useState("");
//   const districts = ["Delhi", "Mumbai", "Bengaluru", "Chennai", "Kolkata", "Hyderabad", "Pune", "Ludhiana"];

//   const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsLoading(true);

//     const form = event.currentTarget;
//     const formData = new FormData(form);
//     const fullName = formData.get("fullName") as string;
//     const email = formData.get("email") as string;
//     const mobile = formData.get("mobile") as string;
//     const aadhaar = formData.get("aadhaar") as string;
//     const address = formData.get("address") as string;
//     const password = formData.get("password") as string;
//     const confirmPassword = formData.get("confirm-password") as string;

//     if (password.length < 6) {
//       toast({
//         variant: "destructive",
//         title: "Registration Failed",
//         description: "Password must be at least 6 characters long.",
//       });
//       setIsLoading(false);
//       return;
//     }

//     if (password !== confirmPassword) {
//       toast({
//         variant: "destructive",
//         title: "Registration Failed",
//         description: "Passwords do not match.",
//       });
//       setIsLoading(false);
//       return;
//     }

//     if (!district) {
//       toast({
//         variant: "destructive",
//         title: "Registration Failed",
//         description: "Please select a district.",
//       });
//       setIsLoading(false);
//       return;
//     }

//     try {
//       const userCredential = await createUserWithEmailAndPassword(auth, email, password);
//       const user = userCredential.user;

//       await updateProfile(user, {
//         displayName: fullName,
//       });

//       await setDoc(doc(db, "users", user.uid), {
//         fullName,
//         email,
//         mobile,
//         aadhaar,
//         district,
//         address,
//       });

//       toast({
//         title: "Registration Successful!",
//         description: "Your account has been created. Redirecting to login...",
//       });

//       setTimeout(() => {
//         router.push('/login');
//       }, 2000);

//     } catch (error: any) {
//       let description = "An unknown error occurred. Please try again.";
//       if (error.code === 'auth/email-already-in-use') {
//         description = "This email address is already registered. Please try logging in instead.";
//       } else {
//         description = error.message;
//       }
//       toast({
//         variant: "destructive",
//         title: "Registration Failed",
//         description: description,
//       });
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   return (
//     <main className="flex min-h-dvh w-full items-center justify-center bg-muted/40 py-12 px-4">
//       <Card className="w-full max-w-2xl shadow-2xl">
//         <CardHeader className="text-center">
//            <Link href="/" className="inline-flex justify-center items-center gap-3 mb-4">
//               <LogoOfIndia className="h-10 w-10 text-primary" />
//               <h1 className="font-headline text-2xl font-bold leading-tight">CivicConnect Portal</h1>
//             </Link>
//           <CardTitle className="text-3xl font-headline">Citizen Registration</CardTitle>
//           <CardDescription>
//             Create your account to start lodging and tracking grievances.
//           </CardDescription>
//         </CardHeader>
//         <CardContent>
//           <form className="grid gap-6" onSubmit={handleSubmit}>
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <div className="space-y-2">
//                 <Label htmlFor="fullName">Full Name</Label>
//                 <Input id="fullName" name="fullName" placeholder="John Doe" required />
//               </div>
//               <div className="space-y-2">
//                 <Label htmlFor="email">Email Address</Label>
//                 <Input id="email" name="email" type="email" placeholder="m@example.com" required />
//               </div>
//             </div>
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <div className="space-y-2">
//                 <Label htmlFor="mobile">Mobile Number</Label>
//                 <Input id="mobile" name="mobile" type="tel" placeholder="9876543210" required />
//               </div>
//               <div className="space-y-2">
//                 <Label htmlFor="aadhaar">Aadhaar / ID No. (Optional)</Label>
//                 <Input id="aadhaar" name="aadhaar" placeholder="XXXX XXXX XXXX" />
//               </div>
//             </div>
//             <div className="space-y-2">
//               <Label htmlFor="district">District/City</Label>
//               <Select onValueChange={setDistrict} value={district}>
//                 <SelectTrigger id="district" name="district">
//                   <SelectValue placeholder="Select your district/city" />
//                 </SelectTrigger>
//                 <SelectContent>
//                   {districts.map((d) => (
//                     <SelectItem key={d} value={d}>
//                       {d}
//                     </SelectItem>
//                   ))}
//                 </SelectContent>
//               </Select>
//             </div>
//             <div className="space-y-2">
//               <Label htmlFor="address">Full Address</Label>
//               <Textarea id="address" name="address" placeholder="Enter your full street address, including pincode" required />
//             </div>
//              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                 <div className="space-y-2">
//                     <Label htmlFor="password">Password</Label>
//                     <div className="relative">
//                       <Input
//                         id="password"
//                         name="password"
//                         type={showPassword ? "text" : "password"}
//                         required
//                         className="pr-10"
//                       />
//                       <Button
//                         type="button"
//                         variant="ghost"
//                         size="icon"
//                         className="absolute inset-y-0 right-0 h-full w-auto px-3 py-2 text-muted-foreground"
//                         onClick={() => setShowPassword((prev) => !prev)}
//                       >
//                         {showPassword ? <EyeOff /> : <Eye />}
//                         <span className="sr-only">
//                           {showPassword ? "Hide password" : "Show password"}
//                         </span>
//                       </Button>
//                     </div>
//                 </div>
//                 <div className="space-y-2">
//                     <Label htmlFor="confirm-password">Confirm Password</Label>
//                     <div className="relative">
//                       <Input
//                         id="confirm-password"
//                         name="confirm-password"
//                         type={showConfirmPassword ? "text" : "password"}
//                         required
//                         className="pr-10"
//                       />
//                       <Button
//                         type="button"
//                         variant="ghost"
//                         size="icon"
//                         className="absolute inset-y-0 right-0 h-full w-auto px-3 py-2 text-muted-foreground"
//                         onClick={() => setShowConfirmPassword((prev) => !prev)}
//                       >
//                         {showConfirmPassword ? <EyeOff /> : <Eye />}
//                         <span className="sr-only">
//                           {showConfirmPassword ? "Hide password" : "Show password"}
//                         </span>
//                       </Button>
//                     </div>
//                 </div>
//             </div>
//             <Button type="submit" className="w-full !mt-6" size="lg" disabled={isLoading}>
//               {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
//               Create Account
//             </Button>
//           </form>
//         </CardContent>
//         <CardFooter>
//           <p className="w-full text-center text-sm text-muted-foreground">
//             Already have an account?{" "}
//             <Link href="/login" className="font-medium text-primary hover:underline">
//               Login
//             </Link>
//           </p>
//         </CardFooter>
//       </Card>
//     </main>
//   );
// }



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
import { LogoOfIndia } from "@/components/icons/logo-of-india";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Firebase Imports
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [district, setDistrict] = useState("");

  const districts = [
    "Delhi", "Mumbai", "Bengaluru", "Chennai", 
    "Kolkata", "Hyderabad", "Pune", "Ludhiana"
  ];

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const fullName = formData.get("fullName") as string;
    const email = formData.get("email") as string;
    const mobile = formData.get("mobile") as string;
    const aadhaar = formData.get("aadhaar") as string;
    const address = formData.get("address") as string;
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirm-password") as string;

    // 1. Validation Logic
    if (password.length < 6) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Password must be at least 6 characters.",
      });
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Passwords do not match.",
      });
      setIsLoading(false);
      return;
    }

    if (!district) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please select a district.",
      });
      setIsLoading(false);
      return;
    }

    try {
      // 2. Create User in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 3. Update Auth Profile (Display Name)
      await updateProfile(user, { displayName: fullName });

      // 4. Create User Document in Firestore
      // CRITICAL: This matches your rule: allow create: if isOwner(userId) && request.resource.data.id == userId;
      await setDoc(doc(db, "users", user.uid), {
        id: user.uid,              // Required by Security Rules
        uid: user.uid,             // Added for easy querying
        fullName,
        email,
        mobile,
        aadhaar: aadhaar || "",    // Avoids undefined errors
        district,
        address,
        role: "citizen",           // Sets default role for your RBAC
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast({
        title: "Success!",
        description: "Account created. Redirecting to login...",
      });

      // 5. Short delay to ensure Firestore propagation before redirect
      setTimeout(() => {
        router.push("/login");
      }, 1500);

    } catch (error: any) {
      console.error("Registration Error:", error);
      
      let message = "An unexpected error occurred.";
      if (error.code === "auth/email-already-in-use") {
        message = "This email is already in use.";
      } else if (error.code === "permission-denied") {
        message = "Firestore permission denied. Check your security rules.";
      }

      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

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
          <form className="grid gap-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" name="fullName" placeholder="Enter legal name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" name="email" type="email" placeholder="name@example.com" required />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input id="mobile" name="mobile" type="tel" placeholder="10-digit number" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="aadhaar">Aadhaar / ID No. (Optional)</Label>
                <Input id="aadhaar" name="aadhaar" placeholder="12-digit Aadhaar" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="district">District/City</Label>
              <Select onValueChange={setDistrict} value={district}>
                <SelectTrigger id="district">
                  <SelectValue placeholder="Select your district" />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Full Address</Label>
              <Textarea id="address" name="address" placeholder="Street, Locality, Pincode" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute inset-y-0 right-0"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    name="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute inset-y-0 right-0"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full mt-4" size="lg" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Account
            </Button>
          </form>
        </CardContent>
        <CardFooter>
          <p className="w-full text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">Login</Link>
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
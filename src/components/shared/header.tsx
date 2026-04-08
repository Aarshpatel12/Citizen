"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, User as UserIcon, LogOut, Globe, Accessibility, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LogoOfIndia } from "@/components/icons/logo-of-india";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setIsLoading(true);
      if (currentUser) {
        setUser(currentUser);
        try {
          const docRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setUserRole(docSnap.data().role);
          } else {
            setUserRole(null);
          }
        } catch (error) {
            console.error("Failed to fetch user role", error);
            setUserRole(null);
        }
      } else {
        setUser(null);
        setUserRole(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-sm">
      {/* Top Banner */}
      <div className="bg-blue-900 text-white">
        <div className="container flex h-8 items-center justify-between px-4 text-xs md:px-6">
          <p>An official website of the Government of India</p>
          <div className="flex items-center gap-4">
             <button className="flex items-center gap-1 hover:underline">
                <Globe className="h-3 w-3" />
                <span>English</span>
             </button>
             <button className="hover:underline" aria-label="Accessibility Options">
                <Accessibility className="h-4 w-4" />
             </button>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="container flex h-20 items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-3">
            <LogoOfIndia className="h-12 w-12 text-blue-900" />
            <div className="flex flex-col">
              <span className="font-medium text-sm text-blue-900">सत्यमेव जयते</span>
              <span className="font-headline text-xl font-bold text-gray-800">CivicConnect Portal</span>
            </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-4 md:flex">
          {isLoading ? (
            <Skeleton className="h-10 w-32" />
          ) : user ? (
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-3 h-auto py-2 px-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? ''} />
                    <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                  </Avatar>
                   <div className="text-left">
                       <p className="text-sm font-medium">{user.displayName}</p>
                       <p className="text-xs text-muted-foreground">{userRole ? userRole.replace('_', ' ').split(' ').map(w => w[0].toUpperCase() + w.substring(1)).join(' ') : 'User'}</p>
                   </div>
                   <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-2">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {userRole && (
                  <DropdownMenuItem asChild>
                    <Link href={`/${userRole}/dashboard`} className="cursor-pointer"><UserIcon className="mr-2 h-4 w-4" />Dashboard</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild>
              <Link href="/login">Login / Register</Link>
            </Button>
          )}
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px]">
                <div className="p-6">
                  {isLoading ? (
                     <div className="flex items-center gap-4">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-[150px]" />
                          <Skeleton className="h-4 w-[100px]" />
                        </div>
                      </div>
                  ) : user ? (
                    <div className="flex items-center gap-4">
                         <Avatar className="h-12 w-12">
                            <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? ''} />
                            <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                          </Avatar>
                           <div>
                               <p className="text-base font-semibold">{user.displayName}</p>
                               <p className="text-sm text-muted-foreground">{user.email}</p>
                           </div>
                    </div>
                  ) : (
                    <Link href="/" className="flex items-center gap-2">
                      <LogoOfIndia className="h-8 w-8 text-primary" />
                      <span className="font-bold">CivicConnect Portal</span>
                    </Link>
                  )}
                </div>
                <div className="flex flex-col gap-4 p-6 border-t">
                  {isLoading ? (
                     <Skeleton className="h-10 w-full" />
                  ) : user ? (
                    <>
                      {userRole && (
                        <Button asChild variant="outline" onClick={() => setIsMobileMenuOpen(false)} size="lg">
                          <Link href={`/${userRole}/dashboard`}>Dashboard</Link>
                        </Button>
                      )}
                      <Button variant="destructive" onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} size="lg">
                        Logout
                      </Button>
                    </>
                  ) : (
                    <Button asChild onClick={() => setIsMobileMenuOpen(false)} size="lg">
                      <Link href="/login">Login / Register</Link>
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
        </div>
      </div>
    </header>
  );
}

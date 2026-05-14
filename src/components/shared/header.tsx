"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, User as UserIcon, LogOut, Languages, ChevronDown, Landmark } from "lucide-react";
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
import { cn } from "@/lib/utils";

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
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
    router.push('/');
    await signOut(auth);
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-sm shadow-sm" role="banner">
      {/* Top Bar */}
      <div className="bg-blue-900 text-white">
        <div className="container mx-auto flex h-10 items-center justify-between px-4 text-xs md:px-6">
          <p className="font-medium">An official website of the Government of India</p>
          <div className="hidden items-center gap-4 md:flex">
            <div className="flex items-center gap-1">
              <span className="mr-2 text-white/80">Text Size:</span>
              <button className="h-6 w-6 rounded-full border border-white/50 text-xs flex items-center justify-center hover:bg-white/10" aria-label="Decrease text size">A-</button>
              <button className="h-6 w-6 rounded-full border border-white/50 text-xs flex items-center justify-center hover:bg-white/10" aria-label="Default text size">A</button>
              <button className="h-6 w-6 rounded-full border border-white/50 text-xs flex items-center justify-center hover:bg-white/10" aria-label="Increase text size">A+</button>
            </div>
             {mounted ? (
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                   <button className="flex items-center gap-1 hover:bg-white/10 px-2 py-1 rounded-md">
                      <Languages className="h-4 w-4" />
                      <span>English</span>
                      <ChevronDown className="h-3 w-3"/>
                   </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>English</DropdownMenuItem>
                  <DropdownMenuItem disabled>हिन्दी (Coming Soon)</DropdownMenuItem>
                </DropdownMenuContent>
               </DropdownMenu>
             ) : (
                <button className="flex items-center gap-1 hover:bg-white/10 px-2 py-1 rounded-md">
                    <Languages className="h-4 w-4" />
                    <span>English</span>
                    <ChevronDown className="h-3 w-3"/>
                </button>
             )}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="container mx-auto flex h-20 items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="CivicConnect Portal Home">
            <LogoOfIndia className="h-14 w-14 text-blue-900" />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-gray-800">Government of India</span>
              <span className="font-headline text-xl font-bold text-gray-900">CivicConnect Portal</span>
              <span className="text-xs text-gray-500">Ministry of Electronics & IT</span>
            </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-4 md:flex" aria-label="Main navigation">
          {!mounted || isLoading ? (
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
              <Link href="/login">
                Login
                <ChevronDown className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          )}
        </nav>

        {/* Mobile Navigation Trigger */}
        <div className="md:hidden">
            {mounted ? (
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Open mobile menu">
                    <Menu className="h-6 w-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] p-0">
                   <nav className="flex flex-col h-full" aria-label="Mobile navigation">
                      <div className="p-6 border-b">
                        {!mounted || isLoading ? (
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
                            <span className="font-bold">CivicConnect</span>
                          </Link>
                        )}
                      </div>
                      <div className="flex flex-col gap-4 p-6">
                        {!mounted || isLoading ? (
                           <Skeleton className="h-10 w-full" />
                        ) : user ? (
                          <>
                            {userRole && (
                              <Button asChild variant="outline" onClick={() => setIsMobileMenuOpen(false)} size="lg">
                                <Link href={`/${userRole}/dashboard`}>Go to Dashboard</Link>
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
                       <div className="mt-auto p-6 border-t">
                          <div className="flex flex-col gap-4">
                             <button className="flex items-center gap-2 text-sm text-muted-foreground"><Languages className="h-4 w-4"/> English</button>
                             <div className="flex items-center gap-2 text-sm text-muted-foreground">
                               <span>Text Size:</span>
                                <button className="h-6 w-6 rounded-full border text-xs flex items-center justify-center" aria-label="Decrease text size">A-</button>
                                <button className="h-6 w-6 rounded-full border text-xs flex items-center justify-center" aria-label="Default text size">A</button>
                                <button className="h-6 w-6 rounded-full border text-xs flex items-center justify-center" aria-label="Increase text size">A+</button>
                             </div>
                          </div>
                       </div>
                   </nav>
                </SheetContent>
              </Sheet>
            ) : (
              <Button variant="ghost" size="icon" aria-label="Open mobile menu">
                <Menu className="h-6 w-6" />
              </Button>
            )}
        </div>
      </div>
    </header>
  );
}

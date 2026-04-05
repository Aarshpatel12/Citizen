"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, User as UserIcon, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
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

export function Header({ children }: { children?: React.ReactNode }) {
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
    router.push('/login');
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-20 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-4">
          {children}
          <Link href="/" className="flex items-center gap-3" onClick={() => setIsMobileMenuOpen(false)}>
            <LogoOfIndia className="h-10 w-10 text-primary" />
            <div className="flex flex-col">
              <span className="font-headline text-xl font-bold leading-tight">CivicConnect Portal</span>
              <span className="text-sm text-muted-foreground">Ministry of Public Grievances</span>
            </div>
          </Link>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden">
          {!children && (
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] p-0">
                <SheetHeader className="border-b p-4">
                  <SheetTitle asChild>
                    <Link href="/" className="flex items-center gap-2" onClick={() => setIsMobileMenuOpen(false)}>
                      <LogoOfIndia className="h-6 w-6 text-primary" />
                      <span className="font-bold">CivicConnect Portal</span>
                    </Link>
                  </SheetTitle>
                  <SheetDescription className="sr-only">Main menu</SheetDescription>
                </SheetHeader>
                <div className="flex flex-col gap-4 p-6">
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
                    <Button asChild variant="default" onClick={() => setIsMobileMenuOpen(false)} size="lg">
                      <Link href="/login">Login / Register</Link>
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          )}
        </div>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-4 md:flex">
          {isLoading ? (
            <Skeleton className="h-10 w-24" />
          ) : user ? (
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full">
                  <Avatar>
                    <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? ''} />
                    <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {userRole && (
                  <DropdownMenuItem asChild>
                    <Link href={`/${userRole}/dashboard`}><UserIcon className="mr-2 h-4 w-4" />Dashboard</Link>
                  </DropdownMenuItem>
                )}
                {userRole && <DropdownMenuSeparator />}
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="lg">
              <Link href="/login">Login / Register</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

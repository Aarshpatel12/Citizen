
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User, signOut } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot, limit } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Users, LayoutGrid, Loader2, LogOut, PanelLeft, PlusCircle, Settings, Shield, Bell, Search, Command, BarChart, X, Megaphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface UserProfile {
  fullName: string;
  email: string;
  role: string;
}

const NavLink = ({ href, icon: Icon, label }: { href: string, icon: React.ElementType, label: string }) => {
  const pathname = usePathname();
  const isActive = href === "/super_admin/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg text-indigo-200 transition-colors hover:bg-white/10 hover:text-white md:h-8 md:w-8",
            isActive && "bg-white/20 text-white"
          )}
        >
          <Icon className="h-5 w-5" />
          <span className="sr-only">{label}</span>
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
};

const MobileNavLink = ({ href, icon: Icon, label }: { href: string, icon: React.ElementType, label: string }) => {
    const pathname = usePathname();
    const isActive = href === "/super_admin/dashboard" ? pathname === href : pathname.startsWith(href);
    return (
        <Link href={href} className={cn("flex items-center gap-4 rounded-lg px-3 py-2 text-indigo-100 transition-all hover:text-white hover:bg-white/10", isActive && "bg-white/20 text-white")}>
            <Icon className="h-4 w-4" />
            {label}
        </Link>
    )
}

export default function SuperAdminPortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const [authInitialized, setAuthInitialized] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] = useState<"loading" | "loaded" | "error" | "role-mismatch">("loading");
  
  const [activeBroadcast, setActiveBroadcast] = useState<{ id: string; message: string; type: 'Info' | 'Warning' | 'Critical' } | null>(null);
  const [isBroadcastDismissed, setIsBroadcastDismissed] = useState(false);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthInitialized(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authInitialized) return;
  
    if (firebaseUser) {
      setProfileStatus("loading");
      getDoc(doc(db, "users", firebaseUser.uid))
        .then((docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data() as UserProfile;
            if (userData.role === "super_admin") {
              setUserProfile(userData);
              setProfileStatus("loaded");
            } else {
              setProfileStatus("role-mismatch");
              toast({ variant: "destructive", title: "Access Denied", description: "You do not have permission." });
              router.replace(`/${userData.role || 'citizen'}/dashboard`);
            }
          } else {
            setProfileStatus("error");
            signOut(auth);
          }
        })
        .catch((err) => {
          console.error("Firestore error:", err);
          setProfileStatus("error");
          signOut(auth);
        });
    } else {
      if (pathname.startsWith("/super_admin")) {
        router.replace("/login");
      }
    }
  }, [authInitialized, firebaseUser, router, toast, pathname]);

    // Add new effect for broadcast listener
  useEffect(() => {
    const broadcastQuery = query(
      collection(db, "broadcasts"),
      where("isActive", "==", true),
      limit(1)
    );

    const unsubscribe = onSnapshot(broadcastQuery, (snapshot) => {
      if (!snapshot.empty) {
        const broadcastData = snapshot.docs[0].data();
        const broadcastId = snapshot.docs[0].id;
        
        if (activeBroadcast?.id !== broadcastId) {
          setActiveBroadcast({ id: broadcastId, ...broadcastData } as any);
          setIsBroadcastDismissed(false);
        }
      } else {
        setActiveBroadcast(null);
      }
    });

    return () => unsubscribe();
  }, [activeBroadcast]);
  
  const getPageTitle = () => {
    if (pathname === "/super_admin/dashboard") return "Super Admin Dashboard";
    if (pathname.includes("/users")) return "User Management";
    if (pathname.includes("/settings")) return "System Settings";
    if (pathname.includes("/analytics")) return "Platform Analytics";
    return "Super Admin Portal";
  };


  const handleLogout = async () => {
    router.push('/');
    await signOut(auth);
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'SA';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  if (!authInitialized || profileStatus === "loading") {
     return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Loading Super Admin Portal</h1>
        <p className="text-sm text-muted-foreground max-w-sm">Verifying credentials and fetching your profile...</p>
      </div>
    );
  }
  
  if (profileStatus === "role-mismatch" || profileStatus === "error") {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Redirecting...</h1>
        <p className="text-sm text-muted-foreground max-w-sm">There was a problem loading your session.</p>
      </div>
    );
  }

  if (profileStatus === "loaded" && userProfile) {
    return (
      <TooltipProvider>
        <div className="flex min-h-screen w-full bg-background">
          <aside className="fixed inset-y-0 left-0 z-10 hidden w-16 flex-col border-r bg-[#1A237E] sm:flex">
            <nav className="flex flex-col items-center gap-4 px-2 py-4">
              <Link
                href="/super_admin/dashboard"
                className="group mb-2 flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
              >
                <Shield className="h-4 w-4 transition-all group-hover:scale-110" />
                <span className="sr-only">CivicConnect</span>
              </Link>
              <NavLink href="/super_admin/dashboard" icon={LayoutGrid} label="Dashboard" />
              <NavLink href="/super_admin/users" icon={Users} label="User Management" />
              <NavLink href="/super_admin/analytics" icon={BarChart} label="Analytics" />
            </nav>
            <nav className="mt-auto flex flex-col items-center gap-4 px-2 py-4">
              <NavLink href="/super_admin/settings" icon={Settings} label="Settings" />
            </nav>
          </aside>

          <div className="flex flex-col sm:ml-16 w-full">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-black/10 bg-gradient-to-r from-gray-800 via-gray-900 to-black px-4 text-primary-foreground shadow-lg sm:px-6">
                <div className="flex items-center gap-4">
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button size="icon" variant="ghost" className="sm:hidden text-white hover:bg-white/20 hover:text-white">
                        <PanelLeft className="h-5 w-5" />
                        <span className="sr-only">Toggle Menu</span>
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="sm:max-w-xs bg-[#1A237E] text-white border-r-0">
                      <nav className="grid gap-2 text-base font-medium p-4">
                         <Link
                          href="/super_admin/dashboard"
                          className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground mb-4"
                        >
                          <Shield className="h-5 w-5 transition-all group-hover:scale-110" />
                          <span className="sr-only">CivicConnect</span>
                        </Link>
                        <MobileNavLink href="/super_admin/dashboard" icon={LayoutGrid} label="Dashboard" />
                        <MobileNavLink href="/super_admin/users" icon={Users} label="User Management" />
                        <MobileNavLink href="/super_admin/analytics" icon={BarChart} label="Analytics" />
                        <MobileNavLink href="/super_admin/settings" icon={Settings} label="Settings" />
                      </nav>
                    </SheetContent>
                  </Sheet>
                  <h1 className="text-xl font-semibold md:text-2xl tracking-tight">{getPageTitle()}</h1>
                </div>

                <div className="flex items-center gap-2 md:gap-4">
                    <Button variant="outline" className="hidden h-9 items-center gap-2 bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white rounded-lg px-3 py-2 text-sm md:flex">
                        <Search className="h-4 w-4" />
                        <span className="text-white/80">Search...</span>
                        <kbd className="ml-4 pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-white/20 bg-white/10 px-1.5 font-mono text-[10px] font-medium text-white/80">
                            <Command className="h-2.5 w-2.5" />K
                        </kbd>
                    </Button>
                    
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" className="relative rounded-full text-white hover:bg-white/20">
                            <Bell className="h-5 w-5" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>Notifications</TooltipContent>
                    </Tooltip>
                    
                    <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-full ring-2 ring-offset-2 ring-offset-gray-900 ring-white/50 hover:bg-white/20">
                            <Avatar>
                            <AvatarImage src={firebaseUser?.photoURL ?? undefined} alt={userProfile.fullName} />
                            <AvatarFallback className="bg-indigo-900/50 text-white">{getInitials(userProfile.fullName)}</AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="mt-2">
                        <DropdownMenuLabel>
                        <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{userProfile.fullName}</p>
                            <p className="text-xs leading-none text-muted-foreground">{userProfile.email}</p>
                        </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild><Link href="/super_admin/settings" className="flex items-center cursor-pointer"><Settings className="mr-2 h-4 w-4" />Settings</Link></DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-500 focus:bg-red-50 focus:text-red-600">
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            <main className="flex-1 p-4 sm:p-6 bg-muted/40">
                {activeBroadcast && !isBroadcastDismissed && (
                    <Alert
                        variant={activeBroadcast.type === 'Critical' ? 'destructive' : 'default'}
                        className={cn(
                            "mb-6 shadow-lg relative pr-10",
                            activeBroadcast.type === 'Info' && "bg-blue-50 border-blue-300 text-blue-900",
                            activeBroadcast.type === 'Warning' && "bg-amber-50 border-amber-300 text-amber-900",
                        )}
                    >
                        <Megaphone className={cn(
                            "h-4 w-4",
                            activeBroadcast.type === 'Info' && "!text-blue-900",
                            activeBroadcast.type === 'Warning' && "!text-amber-900",
                            activeBroadcast.type === 'Critical' && "!text-destructive",
                        )} />
                        <AlertTitle className="font-bold">
                            {activeBroadcast.type} Announcement
                        </AlertTitle>
                        <AlertDescription className={cn(activeBroadcast.type !== 'Critical' && 'text-foreground/80')}>
                            {activeBroadcast.message}
                        </AlertDescription>
                        <button
                            onClick={() => setIsBroadcastDismissed(true)}
                            className="absolute top-2 right-2 p-1 rounded-full text-foreground/60 hover:bg-black/10 hover:text-foreground transition-colors"
                            aria-label="Dismiss announcement"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </Alert>
                )}
                {children}
            </main>
          </div>
        </div>
      </TooltipProvider>
    );
  }

  return null;
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User, signOut } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot, orderBy, limit, Timestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { formatDistanceToNow } from "date-fns";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FileWarning, LayoutGrid, Loader2, LogOut, PanelLeft, Settings, Landmark, Bell, MessageSquare, Users, X, Megaphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { AppPortalContext, UserProfile } from "@/contexts/AppPortalContext";
import { Badge } from "@/components/ui/badge";

const NavLink = ({ href, icon: Icon, label }: { href: string, icon: React.ElementType, label: string }) => {
  const pathname = usePathname();
  const isActive = href === "/dept_admin/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg text-emerald-200 transition-colors hover:bg-white/10 hover:text-white md:h-8 md:w-8",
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
    const isActive = href === "/dept_admin/dashboard" ? pathname === href : pathname.startsWith(href);
    return (
        <Link href={href} className={cn("flex items-center gap-4 rounded-lg px-3 py-2 text-emerald-100 transition-all hover:text-white hover:bg-white/10", isActive && "bg-white/20 text-white")}>
            <Icon className="h-4 w-4" />
            {label}
        </Link>
    )
}

interface ComplaintAlert {
    id: string;
    title: string;
    createdAt: Timestamp;
}

interface Reminder {
    id: string;
    complaintId: string;
    complaintNumber: string;
    complaintTitle: string;
    createdAt: Timestamp;
    read: boolean;
}


export default function DepartmentPortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const [authInitialized, setAuthInitialized] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] = useState<"loading" | "loaded" | "error" | "role-mismatch">("loading");
  
  const [urgentNotifications, setUrgentNotifications] = useState<ComplaintAlert[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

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
            if (userData.role === "dept_admin") {
              setUserProfile(userData);
              setProfileStatus("loaded");
            } else {
              setProfileStatus("role-mismatch");
              router.replace(`/${userData.role}/dashboard`);
            }
          } else {
            setProfileStatus("error");
            toast({ variant: "destructive", title: "Profile Data Missing" });
            signOut(auth);
          }
        })
        .catch((err) => {
          console.error("Firestore error:", err);
          setProfileStatus("error");
          toast({ variant: "destructive", title: "Error fetching profile" });
          signOut(auth);
        });
    } else {
      router.replace("/login");
    }
  }, [authInitialized, firebaseUser, router, toast]);

  // Fetch notifications and reminders
  useEffect(() => {
    if (!userProfile?.assignedDepartment) return;

    let isInitialReminderLoad = true;

    // --- Listener for unread count (new pending complaints) ---
    const unreadQuery = query(
      collection(db, "complaints"),
      where("category", "==", userProfile.assignedDepartment),
      where("status", "==", "Pending")
    );
    const unreadUnsubscribe = onSnapshot(unreadQuery, (snapshot) => {
      setPendingCount(snapshot.size);
    });

    // --- Listener for recent urgent alerts (High priority, pending) ---
    const urgentQuery = query(
      collection(db, "complaints"),
      where("category", "==", userProfile.assignedDepartment),
      where("status", "==", "Pending"),
      where("priority", "==", "High"),
      orderBy("createdAt", "desc"),
      limit(3)
    );
    const urgentUnsubscribe = onSnapshot(urgentQuery, (snapshot) => {
      const urgentComplaints = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as ComplaintAlert);
      setUrgentNotifications(urgentComplaints);
    });
    
    // --- Listener for reminders from super admin ---
    const reminderQuery = query(
        collection(db, "notifications"),
        where("department", "==", userProfile.assignedDepartment),
        where("read", "==", false),
        orderBy("createdAt", "desc")
    );

    const reminderUnsubscribe = onSnapshot(reminderQuery, (snapshot) => {
        const newReminders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data()}) as Reminder);
        setReminders(newReminders);

        if (isInitialReminderLoad) {
            isInitialReminderLoad = false;
            return;
        }

        snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
                const notification = change.doc.data();
                toast({
                    title: "Reminder from Super Admin",
                    description: `Please review complaint #${notification.complaintNumber}.`,
                });
            }
        });
    });

    // --- Listener for broadcasts ---
    const broadcastQuery = query(
      collection(db, "broadcasts"),
      where("isActive", "==", true),
      limit(1)
    );
    const broadcastUnsubscribe = onSnapshot(broadcastQuery, (snapshot) => {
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


    return () => {
      unreadUnsubscribe();
      urgentUnsubscribe();
      reminderUnsubscribe();
      broadcastUnsubscribe();
    };
  }, [userProfile, toast, activeBroadcast]);

  const handleMarkReminderAsRead = async (id: string) => {
    try {
        await updateDoc(doc(db, "notifications", id), { read: true });
    } catch (error) {
        console.error("Failed to mark reminder as read:", error);
    }
  };

  const totalUnreadCount = pendingCount + reminders.length;

  const getPageTitle = () => {
    if (pathname === "/dept_admin/dashboard") return `${userProfile?.assignedDepartment || ''} Dept. Dashboard`;
    if (pathname.includes("/dept_admin/team")) return "Team Management";
    if (pathname.includes("/dept_admin/settings")) return "Department Settings";
    if (pathname.includes("/dept_admin/chat")) return "Team Messages";
    return "Department Portal";
  };


  const handleLogout = async () => {
    router.push('/');
    await signOut(auth);
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'DA';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const contextValue = { firebaseUser, userProfile, profileStatus };

  const loaderUi = (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Loading Department Portal</h1>
        <p className="text-sm text-muted-foreground max-w-sm">Verifying credentials and fetching your profile...</p>
      </div>
  );

  if (profileStatus === "loading" || !authInitialized) {
     return loaderUi;
  }
  
  if (profileStatus !== "loaded" || !userProfile) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 gap-4 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Redirecting...</h1>
      </div>
    );
  }

  return (
    <AppPortalContext.Provider value={contextValue}>
      <TooltipProvider>
        <div className="flex min-h-screen w-full bg-background">
          <aside className="fixed inset-y-0 left-0 z-10 hidden w-16 flex-col border-r bg-[#0B5345] sm:flex">
            <nav className="flex flex-col items-center gap-4 px-2 py-4">
              <Link
                href="/dept_admin/dashboard"
                className="group mb-2 flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
              >
                <Landmark className="h-4 w-4 transition-all group-hover:scale-110" />
                <span className="sr-only">CivicConnect</span>
              </Link>
              <NavLink href="/dept_admin/dashboard" icon={LayoutGrid} label="Dashboard" />
              <NavLink href="/dept_admin/team" icon={Users} label="Team Management" />
            </nav>
            <nav className="mt-auto flex flex-col items-center gap-4 px-2 py-4">
              <NavLink href="/dept_admin/settings" icon={Settings} label="Settings" />
            </nav>
          </aside>

          <div className="flex flex-col sm:ml-16 w-full">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-green-700 via-teal-600 to-emerald-500 px-4 text-primary-foreground shadow-lg sm:px-6">
                <div className="flex items-center gap-4">
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button size="icon" variant="ghost" className="sm:hidden text-white hover:bg-white/20 hover:text-white">
                        <PanelLeft className="h-5 w-5" />
                        <span className="sr-only">Toggle Menu</span>
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="sm:max-w-xs bg-[#0B5345] text-white border-r-0">
                      <nav className="grid gap-2 text-base font-medium p-4">
                          <Link
                          href="/dept_admin/dashboard"
                          className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground mb-4"
                        >
                          <Landmark className="h-5 w-5 transition-all group-hover:scale-110" />
                          <span className="sr-only">CivicConnect</span>
                        </Link>
                        <MobileNavLink href="/dept_admin/dashboard" icon={LayoutGrid} label="Dashboard" />
                        <MobileNavLink href="/dept_admin/team" icon={Users} label="Team Management" />
                        <MobileNavLink href="/dept_admin/settings" icon={Settings} label="Settings" />
                      </nav>
                    </SheetContent>
                  </Sheet>
                  <h1 className="text-xl font-semibold md:text-2xl tracking-tight truncate">{getPageTitle()}</h1>
                </div>

                <div className="flex items-center gap-2 md:gap-4">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="relative rounded-full text-white hover:bg-white/20">
                                <Bell className="h-5 w-5" />
                                {totalUnreadCount > 0 && (
                                    <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs font-bold ring-2 ring-teal-600">
                                        {totalUnreadCount}
                                    </span>
                                )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-80">
                            <div className="p-2">
                                <h4 className="font-medium text-sm">Notifications</h4>
                                <p className="text-sm text-muted-foreground">Recent alerts and reminders.</p>
                            </div>
                            <div className="mt-2 space-y-1">
                                {reminders.length === 0 && urgentNotifications.length === 0 ? (
                                     <p className="text-center text-sm text-muted-foreground p-4">No new urgent alerts or reminders.</p>
                                ) : (
                                  <>
                                    {reminders.map(reminder => (
                                      <Link key={reminder.id} href={`/dept_admin/complaints/view/${reminder.complaintId}`} className="block p-2 rounded-md hover:bg-muted -mx-1" onClick={() => handleMarkReminderAsRead(reminder.id)}>
                                        <p className="font-semibold text-xs text-blue-600 flex items-center gap-1.5">
                                          <Bell className="h-3 w-3" />
                                          Reminder from Super Admin
                                        </p>
                                        <p className="text-sm truncate mt-1">{reminder.complaintTitle}</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">{formatDistanceToNow(reminder.createdAt.toDate(), { addSuffix: true })}</p>
                                      </Link>
                                    ))}
                                    {urgentNotifications.map(notif => (
                                        <Link key={notif.id} href={`/dept_admin/complaints/view/${notif.id}`} className="block p-2 rounded-md hover:bg-muted -mx-1">
                                            <p className="font-semibold text-xs text-destructive flex items-center gap-1.5">
                                                <span className="relative flex h-2 w-2">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
                                                </span>
                                                New High Priority Complaint
                                            </p>
                                            <p className="text-sm truncate mt-1">{notif.title}</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">{notif.createdAt ? formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true }) : ''}</p>
                                        </Link>
                                    ))}
                                  </>
                                )}
                            </div>
                        </PopoverContent>
                    </Popover>

                     <Tooltip>
                        <TooltipTrigger asChild>
                             <Button asChild variant="ghost" size="icon" className="relative rounded-full text-white hover:bg-white/20">
                                <Link href={pathname === "/dept_admin/chat" ? "/dept_admin/dashboard" : "/dept_admin/chat"}>
                                    <MessageSquare className="h-5 w-5" />
                                </Link>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>Messages</TooltipContent>
                    </Tooltip>

                    <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-full ring-2 ring-offset-2 ring-offset-teal-600 ring-white/50 hover:bg-white/20">
                            <Avatar>
                            <AvatarImage src={firebaseUser?.photoURL ?? undefined} alt={userProfile.fullName} />
                            <AvatarFallback className="bg-emerald-900/50 text-white">{getInitials(userProfile.fullName)}</AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="mt-2">
                        <DropdownMenuLabel>
                        <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{userProfile.fullName}</p>
                            <p className="text-xs leading-none text-muted-foreground">{userProfile.email}</p>
                            <p className="text-xs leading-none text-muted-foreground pt-1"><Badge variant="secondary">{userProfile.assignedDepartment} Dept.</Badge></p>
                        </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild><Link href="/dept_admin/settings" className="flex items-center cursor-pointer"><Settings className="mr-2 h-4 w-4" />Settings</Link></DropdownMenuItem>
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
    </AppPortalContext.Provider>
  );
}


"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useSuperAdminPortal } from "@/contexts/SuperAdminPortalContext";
import { FileText, LayoutGrid, Settings, Search, Loader2, Link as LinkIcon, Command as CommandIcon, Users, BarChart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import Link from "next/link";

// Debounce hook to delay search execution
function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
}

export function SuperAdminCommandPalette({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
    const router = useRouter();
    const { allComplaints, complaintsStatus, allUsers, usersStatus } = useSuperAdminPortal();
    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearchTerm = useDebounce(searchTerm, 300);

    const navigationActions = useMemo(() => [
        { label: "Dashboard", href: "/super_admin/dashboard", icon: LayoutGrid },
        { label: "User Management", href: "/super_admin/users", icon: Users },
        { label: "Platform Analytics", href: "/super_admin/analytics", icon: BarChart },
        { label: "Settings", href: "/super_admin/settings", icon: Settings },
    ], []);

    const filteredNav = useMemo(() => {
        if (!debouncedSearchTerm) return [];
        return navigationActions.filter(item => item.label.toLowerCase().includes(debouncedSearchTerm.toLowerCase()));
    }, [debouncedSearchTerm, navigationActions]);
    
    const filteredUsers = useMemo(() => {
        if (!debouncedSearchTerm || usersStatus === 'loading') return [];
        const term = debouncedSearchTerm.toLowerCase();
        return allUsers.filter(user =>
            user.fullName.toLowerCase().includes(term) ||
            user.email.toLowerCase().includes(term)
        );
    }, [debouncedSearchTerm, allUsers, usersStatus]);

    const filteredComplaints = useMemo(() => {
        if (!debouncedSearchTerm || complaintsStatus === 'loading') return [];
        const term = debouncedSearchTerm.toLowerCase();
        return allComplaints.filter(complaint =>
            complaint.title.toLowerCase().includes(term) ||
            complaint.applicationNumber.toLowerCase().includes(term)
        );
    }, [debouncedSearchTerm, allComplaints, complaintsStatus]);

    const handleSelect = (path: string) => {
        router.push(path);
        onOpenChange(false);
    };
    
    // Reset search term when dialog closes
    useEffect(() => {
        if (!open) {
            const timer = setTimeout(() => setSearchTerm(""), 200);
            return () => clearTimeout(timer);
        }
    }, [open]);
    
    const getInitials = (name: string | null | undefined) => {
      if (!name) return 'U';
      return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    };

    const isLoading = usersStatus === 'loading' || complaintsStatus === 'loading';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 gap-0 max-w-2xl top-[15vh] shadow-2xl">
                <DialogTitle className="sr-only">Global Search Command Palette</DialogTitle>
                <div className="flex items-center border-b px-4">
                    <Search className="h-5 w-5 mr-3 text-muted-foreground"/>
                    <Input
                        placeholder="Search users, complaints, or navigate..."
                        className="h-14 border-none text-base focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                    />
                </div>
                <div className="p-2 max-h-[400px] overflow-y-auto">
                    {!debouncedSearchTerm && (
                         <div className="p-3 text-sm text-muted-foreground">
                            <p className="font-semibold mb-2">Quick Navigation</p>
                             <div className="space-y-1">
                                {navigationActions.map(item => (
                                    <div key={item.href} className="flex items-center justify-between p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelect(item.href)}>
                                        <div className="flex items-center gap-3">
                                            <item.icon className="h-5 w-5" />
                                            <span>{item.label}</span>
                                        </div>
                                        <LinkIcon className="h-4 w-4" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {debouncedSearchTerm && isLoading && (
                        <div className="flex items-center justify-center p-8 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <span className="ml-3">Searching...</span>
                        </div>
                    )}

                    {filteredNav.length > 0 && (
                        <div className="mb-4">
                            <h3 className="text-xs font-semibold text-muted-foreground px-3 mb-1">Navigation</h3>
                             {filteredNav.map(item => (
                                <div key={item.href} className="flex items-center justify-between p-3 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelect(item.href)}>
                                    <div className="flex items-center gap-3">
                                        <item.icon className="h-5 w-5" />
                                        <span className="font-medium">{item.label}</span>
                                    </div>
                                    <LinkIcon className="h-4 w-4 text-muted-foreground" />
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {filteredUsers.length > 0 && (
                         <div className="mb-4">
                            <h3 className="text-xs font-semibold text-muted-foreground px-3 mb-1">Users</h3>
                            {filteredUsers.slice(0, 5).map(user => (
                                <div key={user.uid} className="flex items-center justify-between p-3 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelect(`/super_admin/users`)}>
                                    <div className="flex items-center gap-3 truncate">
                                        <Avatar className="h-8 w-8">
                                          <AvatarImage src={user.photoURL} alt={user.fullName} />
                                          <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                                        </Avatar>
                                        <div className="truncate">
                                            <p className="font-medium truncate">{user.fullName}</p>
                                            <p className="text-xs text-muted-foreground">{user.email}</p>
                                        </div>
                                    </div>
                                    <Badge variant="outline">{user.role.replace('_', ' ')}</Badge>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {filteredComplaints.length > 0 && (
                         <div className="mb-4">
                            <h3 className="text-xs font-semibold text-muted-foreground px-3 mb-1">Complaints</h3>
                            {filteredComplaints.slice(0, 5).map(complaint => (
                                <div key={complaint.id} className="flex items-center justify-between p-3 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelect(`/dept_admin/complaints/view/${complaint.id}`)}>
                                    <div className="flex items-center gap-3 truncate">
                                        <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                        <div className="truncate">
                                            <p className="font-medium truncate">{complaint.title}</p>
                                            <p className="text-xs text-muted-foreground">#{complaint.applicationNumber}</p>
                                        </div>
                                    </div>
                                    <Badge variant="outline">{complaint.status}</Badge>
                                </div>
                            ))}
                        </div>
                    )}

                    {debouncedSearchTerm && !isLoading && filteredNav.length === 0 && filteredComplaints.length === 0 && filteredUsers.length === 0 && (
                        <div className="text-center p-12">
                            <p className="font-semibold">No results found for "{debouncedSearchTerm}"</p>
                            <p className="text-sm text-muted-foreground mt-2">Try searching for a different keyword.</p>
                        </div>
                    )}
                </div>
                 <div className="p-3 border-t bg-muted text-xs text-muted-foreground flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CommandIcon className="h-3 w-3" />
                      <span>Global Search</span>
                    </div>
                    <Link href="/super_admin/analytics" className="hover:underline" onClick={() => onOpenChange(false)}>Advanced Search</Link>
                 </div>
            </DialogContent>
        </Dialog>
    );
}

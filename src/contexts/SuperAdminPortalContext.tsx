"use client";

import { createContext, useContext } from "react";
import { User } from "firebase/auth";

// Re-using existing types is good practice.
import { Complaint } from "@/lib/types";
import { UserProfile as BaseUserProfile } from "./AppPortalContext";

// Can extend the base user profile if super admin needs more fields
export interface UserProfile extends BaseUserProfile {}

export interface SuperAdminPortalContextType {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  profileStatus: "loading" | "loaded" | "error" | "role-mismatch";
  allUsers: UserProfile[];
  usersStatus: "loading" | "loaded";
  allComplaints: Complaint[];
  complaintsStatus: "loading" | "loaded";
}

export const SuperAdminPortalContext = createContext<SuperAdminPortalContextType | undefined>(undefined);

export function useSuperAdminPortal() {
  const context = useContext(SuperAdminPortalContext);
  if (!context) {
    throw new Error("useSuperAdminPortal must be used within a SuperAdminPortalProvider");
  }
  return context;
}

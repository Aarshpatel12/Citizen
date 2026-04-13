
"use client";

import { createContext, useContext } from "react";
import { User } from "firebase/auth";
import type { Complaint } from "@/lib/types";

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: string;
  district?: string;
  assignedDepartment?: string;
  // any other fields from firestore user doc
}

export interface AppPortalContextType {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  profileStatus: "loading" | "loaded" | "error" | "role-mismatch";
  complaints: Complaint[];
  complaintsStatus: "loading" | "loaded";
}

export const AppPortalContext = createContext<AppPortalContextType | undefined>(undefined);

export function useAppPortal() {
  const context = useContext(AppPortalContext);
  if (!context) {
    throw new Error("useAppPortal must be used within an AppPortalProvider");
  }
  return context;
}

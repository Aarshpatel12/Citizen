
import { Timestamp } from "firebase/firestore";

export interface Complaint {
  id: string;
  userId: string;
  applicationNumber: string;
  title: string;
  userName: string;
  category: string;
  status: "Pending" | "In-Progress" | "Resolved" | "Rejected" | "Re-assignment Requested" | "Appealed";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  priority?: "High" | "Medium" | "Low";
  severity?: "Critical" | "High" | "Medium" | "Low";
  deadline?: string;
  departmentRemarks?: string;
  location?: string;
  resolutionSummary?: string;
  resolutionPhotoURL?: string;
  reassignmentReason?: string;
  suggestedDepartment?: string;
  reassignmentRemarks?: string;
  coordinates?: { lat: number; lng: number; };
  tags?: string[];
  rejectionReason?: string;
  isAppealed?: boolean;
  appealReason?: string;
  appealDate?: Timestamp;
}

    

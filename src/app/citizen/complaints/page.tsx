
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function ComplaintsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>My Complaints</CardTitle>
        <CardDescription>
          A list of all grievances you have lodged.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card flex flex-col items-center justify-center gap-4">
            <FileText className="h-10 w-10 text-muted-foreground" />
            <div className="space-y-1">
                <h3 className="text-lg font-semibold text-muted-foreground">Complaint History Under Construction</h3>
                <p className="text-sm text-muted-foreground">
                    This section will soon display all your submitted complaints and their statuses.
                </p>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}

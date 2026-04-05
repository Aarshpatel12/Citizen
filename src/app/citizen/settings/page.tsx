
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function SettingsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Settings</CardTitle>
        <CardDescription>
          Manage your account and notification preferences.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card flex flex-col items-center justify-center gap-4">
            <Settings className="h-10 w-10 text-muted-foreground animate-spin" />
            <div className="space-y-1">
                <h3 className="text-lg font-semibold text-muted-foreground">Settings Panel Under Construction</h3>
                <p className="text-sm text-muted-foreground">
                    Functionality to manage your profile will be available here soon.
                </p>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}

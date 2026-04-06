
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DepartmentSettingsPage() {
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Department Settings</CardTitle>
          <CardDescription>
            Manage your department profile and notification settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-20 border-2 border-dashed rounded-lg bg-card">
              <h3 className="text-lg font-semibold text-muted-foreground">Settings Panel Under Construction</h3>
              <p className="text-sm text-muted-foreground mt-2">Functionality to update your profile will be available here soon.</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}

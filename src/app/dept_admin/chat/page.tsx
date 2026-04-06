
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";

export default function ChatPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Chat & Messaging</CardTitle>
        <CardDescription>Communicate with team members and field workers.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center h-64 text-center">
        <MessageSquare className="w-16 h-16 text-muted-foreground" />
        <p className="mt-4 font-semibold">This feature is under construction.</p>
        <p className="text-sm text-muted-foreground">
          A real-time chat interface is coming soon.
        </p>
      </CardContent>
    </Card>
  );
}

    
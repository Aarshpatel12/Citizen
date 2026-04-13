
"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// Firebase
import { addDoc, collection, serverTimestamp, query, where, getDocs, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase/client";

// UI Components
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Megaphone } from "lucide-react";

const broadcastFormSchema = z.object({
  message: z.string().min(10, "Message must be at least 10 characters.").max(280, "Message cannot exceed 280 characters."),
  type: z.enum(["Info", "Warning", "Critical"]),
});

export function CreateBroadcastModal() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  const form = useForm<z.infer<typeof broadcastFormSchema>>({
    resolver: zodResolver(broadcastFormSchema),
    defaultValues: { message: "", type: "Info" },
  });

  async function onSubmit(values: z.infer<typeof broadcastFormSchema>) {
    startSubmitting(async () => {
      try {
        // Deactivate all other active broadcasts to ensure only one is live.
        const activeBroadcastsQuery = query(collection(db, "broadcasts"), where("isActive", "==", true));
        const activeDocs = await getDocs(activeBroadcastsQuery);
        const batch = writeBatch(db);
        activeDocs.forEach(doc => {
            batch.update(doc.ref, { isActive: false });
        });
        await batch.commit();

        // Add the new broadcast as active.
        await addDoc(collection(db, "broadcasts"), {
            message: values.message,
            type: values.type,
            isActive: true,
            createdAt: serverTimestamp(),
        });

        toast({ title: "Broadcast Sent", description: "The announcement is now live for all users." });
        setIsOpen(false);
        form.reset();
      } catch (error) {
        console.error("Error sending broadcast:", error);
        toast({ variant: "destructive", title: "Broadcast Failed", description: "Could not send the announcement." });
      }
    });
  }
  
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      form.reset();
    }
    setIsOpen(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <Megaphone className="mr-2 h-4 w-4" />
          Platform Broadcast
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Platform-Wide Broadcast</DialogTitle>
          <DialogDescription>
            This message will be shown as a banner to all logged-in users until it's replaced or deactivated.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Broadcast Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a broadcast type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Info">Info (Blue)</SelectItem>
                      <SelectItem value="Warning">Warning (Yellow)</SelectItem>
                      <SelectItem value="Critical">Critical (Red)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Scheduled maintenance tonight from 10 PM to 11 PM."
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Broadcast
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

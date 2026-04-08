
"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { onSnapshot, collection, query, where, addDoc, serverTimestamp, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAppPortal, UserProfile } from "@/contexts/AppPortalContext";
import { formatDistanceToNow } from "date-fns";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Loader2, Send, Users, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface TeamMember extends UserProfile {
  id: string;
}

interface Message {
  id: string;
  text: string;
  senderId: string;
  createdAt: any;
}

export default function ChatPage() {
  const { userProfile, profileStatus } = useAppPortal();
  const { toast } = useToast();
  
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedWorker, setSelectedWorker] = useState<TeamMember | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  
  const [isLoadingMembers, setIsLoadingMembers] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, startSending] = useTransition();

  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Fetch team members (sub-members)
  useEffect(() => {
    if (profileStatus !== 'loaded' || !userProfile?.assignedDepartment) {
      setIsLoadingMembers(profileStatus === 'loading');
      return;
    }

    const q = query(
      collection(db, "users"),
      where("assignedDepartment", "==", userProfile.assignedDepartment),
      where("role", "==", "dept_sub_member")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const members = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as TeamMember);
      setTeamMembers(members.sort((a, b) => a.fullName.localeCompare(b.fullName)));
      setIsLoadingMembers(false);
    }, (error) => {
      toast({
        variant: "destructive",
        title: "Error fetching team",
        description: "Could not fetch team members for your department.",
      });
      setIsLoadingMembers(false);
    });

    return () => unsubscribe();
  }, [userProfile, profileStatus, toast]);

  // Generate a consistent conversation ID
  const getConversationId = (uid1: string, uid2: string) => {
    return [uid1, uid2].sort().join('_');
  };

  // Fetch messages for the selected conversation
  useEffect(() => {
    if (!selectedWorker || !userProfile) return;

    setIsLoadingMessages(true);
    const conversationId = getConversationId(userProfile.uid, selectedWorker.id);
    const messagesQuery = query(
      collection(db, "messages"),
      where("conversationId", "==", conversationId),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const fetchedMessages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Message);
      setMessages(fetchedMessages);
      setIsLoadingMessages(false);
    }, (error) => {
      toast({
        variant: "destructive",
        title: "Error fetching messages",
        description: "Could not load the message history for this conversation.",
      });
      setIsLoadingMessages(false);
    });

    return () => unsubscribe();

  }, [selectedWorker, userProfile, toast]);
  
  // Auto-scroll to the bottom of messages
  useEffect(() => {
    if (scrollAreaRef.current) {
        setTimeout(() => {
            const scrollableView = scrollAreaRef.current?.querySelector('div[data-radix-scroll-area-viewport]');
            if (scrollableView) {
                scrollableView.scrollTop = scrollableView.scrollHeight;
            }
        }, 100);
    }
  }, [messages, isLoadingMessages]);


  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedWorker || !userProfile) return;

    startSending(async () => {
        const conversationId = getConversationId(userProfile.uid, selectedWorker.id);
        
        await addDoc(collection(db, "messages"), {
            conversationId: conversationId,
            text: newMessage,
            senderId: userProfile.uid,
            receiverId: selectedWorker.id,
            createdAt: serverTimestamp(),
        });

        setNewMessage("");
    });
  };

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6 h-[calc(100vh-10rem)]">
      {/* Workers List */}
      <Card className="md:col-span-1 xl:col-span-1 h-full flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Team Members</CardTitle>
          <CardDescription>Select a team member to chat.</CardDescription>
        </CardHeader>
        <CardContent className="p-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-2 space-y-1">
              {isLoadingMembers ? (
                [...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
              ) : teamMembers.length > 0 ? (
                teamMembers.map(worker => (
                  <Button
                    key={worker.id}
                    variant="ghost"
                    className={cn(
                        "w-full h-auto justify-start p-3 text-left",
                        selectedWorker?.id === worker.id && "bg-muted"
                    )}
                    onClick={() => setSelectedWorker(worker)}
                  >
                    <Avatar className="h-10 w-10 mr-4">
                      <AvatarImage src={worker.photoURL} alt={worker.fullName} />
                      <AvatarFallback>{getInitials(worker.fullName)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                        <p className="font-semibold truncate">{worker.fullName}</p>
                        <p className="text-xs text-muted-foreground truncate">{(worker as any).employeeId || 'Sub-member'}</p>
                    </div>
                  </Button>
                ))
              ) : (
                <p className="p-4 text-center text-sm text-muted-foreground">No team members found.</p>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat Window */}
      <Card className="md:col-span-2 xl:col-span-3 h-full flex flex-col">
        {selectedWorker ? (
          <>
            <CardHeader className="flex-row items-center space-y-0 gap-4 border-b">
              <Avatar>
                <AvatarImage src={selectedWorker.photoURL} alt={selectedWorker.fullName} />
                <AvatarFallback>{getInitials(selectedWorker.fullName)}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <CardTitle className="text-lg">{selectedWorker.fullName}</CardTitle>
                <CardDescription>Department Sub-Member</CardDescription>
              </div>
            </CardHeader>

            <CardContent className="p-0 flex-1 overflow-hidden">
                <ScrollArea className="h-full" ref={scrollAreaRef}>
                    <div className="p-6 space-y-6">
                        {isLoadingMessages ? (
                            <div className="flex justify-center items-center h-full">
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            </div>
                        ) : messages.length > 0 ? (
                            messages.map(msg => (
                                <div
                                    key={msg.id}
                                    className={cn(
                                        "flex items-end gap-3 max-w-md",
                                        msg.senderId === userProfile?.uid ? "ml-auto flex-row-reverse" : "mr-auto"
                                    )}
                                >
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={msg.senderId === userProfile?.uid ? userProfile.photoURL : selectedWorker.photoURL} />
                                        <AvatarFallback>
                                            {getInitials(msg.senderId === userProfile?.uid ? userProfile.fullName : selectedWorker.fullName)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div
                                        className={cn(
                                            "rounded-lg px-4 py-2 text-sm break-words",
                                            msg.senderId === userProfile?.uid
                                                ? "bg-primary text-primary-foreground rounded-br-none"
                                                : "bg-muted rounded-bl-none"
                                        )}
                                    >
                                        <p>{msg.text}</p>
                                        <p className={cn(
                                            "text-xs mt-1 opacity-70",
                                            msg.senderId === userProfile?.uid ? "text-right" : "text-left"
                                        )}>
                                            {msg.createdAt ? formatDistanceToNow(msg.createdAt.toDate(), { addSuffix: true }) : 'sending...'}
                                        </p>
                                    </div>
                                </div>
                            ))
                        ) : (
                           <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground pt-16">
                                <MessageCircle className="h-12 w-12" />
                                <p className="mt-4 font-semibold">Start a Conversation</p>
                                <p className="text-sm">Send a message to {selectedWorker.fullName}.</p>
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>

            <div className="p-4 border-t bg-background">
                <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }} className="relative">
                    <Textarea
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                        className="pr-20 min-h-12 max-h-40"
                    />
                    <Button type="submit" size="icon" className="absolute right-3 top-1/2 -translate-y-1/2" disabled={!newMessage.trim() || isSending}>
                        {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                </form>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <MessageCircle className="h-16 w-16" />
            <p className="mt-4 font-semibold">Select a Team Member</p>
            <p className="text-sm">Choose a person from the list to start chatting.</p>
          </div>
        )}
      </Card>
    </div>
  );
}


    
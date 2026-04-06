"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, collection, setDoc, serverTimestamp } from "firebase/firestore";
import { getStorage, ref as storageRef, uploadString, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase/client";

// UI Components
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ThumbsUp, FileText, Bot, Loader2, Upload, ArrowRight, ArrowLeft, Check, Camera, Trash2, Video, Circle, Mic, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";


// AI Flows
import { autoCategorizeGrievance } from "@/ai/flows/auto-categorize-grievance";
import { suggestSimilarGrievance, SuggestSimilarGrievanceOutput } from "@/ai/flows/suggest-similar-grievance";
import { triageGrievance } from "@/ai/flows/triage-grievance";

const formSchema = z.object({
  title: z.string().min(10, { message: "Please provide a title of at least 10 characters." }),
  description: z.string().min(50, { message: "Please provide a detailed description of at least 50 characters." }),
  category: z.string({ required_error: "Please select a department or category." }),
  location: z.string().optional(),
  photo: z.string().optional(),
  video: z.string().optional(),
});

type UserProfile = {
  district: string;
  fullName: string;
};

const grievanceCategories = [
  "Water", "Electricity", "Roads", "Sanitation", "Health Department",
  "Education Department", "Transport Department", "Revenue Department",
  "Public Works Department", "Other"
];

export default function NewGrievancePage() {
  const { toast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCategorizing, startCategorizing] = useTransition();
  const [isCheckingSimilar, startCheckingSimilar] = useTransition();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [displayComplaintNumber, setDisplayComplaintNumber] = useState<string | null>(null);

  const [similarComplaints, setSimilarComplaints] = useState<SuggestSimilarGrievanceOutput>([]);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isRecorderOpen, setIsRecorderOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [coordinates, setCoordinates] = useState<{lat: number, lng: number} | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const speechRecognitionRef = useRef<any>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      category: undefined,
      location: "",
      photo: undefined,
      video: undefined,
    },
  });

  const { title, description, category, location, photo: photoValue, video: videoValue } = form.watch();

  // ---- START: Persist form data in localStorage ----
  useEffect(() => {
    // On component mount, load saved data from localStorage
    if (typeof window !== 'undefined') {
      const savedDataJSON = localStorage.getItem('newGrievanceFormData');
      if (savedDataJSON) {
        try {
          const savedData = JSON.parse(savedDataJSON);
          // Set values for fields that were saved.
          if (savedData.title) form.setValue('title', savedData.title);
          if (savedData.description) form.setValue('description', savedData.description);
          if (savedData.category) form.setValue('category', savedData.category, { shouldValidate: true });
          if (savedData.location) form.setValue('location', savedData.location);
        } catch (error) {
          console.error("Failed to parse saved form data:", error);
          localStorage.removeItem('newGrievanceFormData');
        }
      }
    }
  }, [form]);

  useEffect(() => {
    // On form value change, save text fields to localStorage
    if (typeof window !== 'undefined') {
      const dataToSave = { title, description, category, location };
      if (dataToSave.title || dataToSave.description || dataToSave.category || dataToSave.location) {
        localStorage.setItem('newGrievanceFormData', JSON.stringify(dataToSave));
      } else {
        // If all persisted fields are empty, remove the item
        localStorage.removeItem('newGrievanceFormData');
      }
    }
  }, [title, description, category, location]);
  // ---- END: Persist form data in localStorage ----

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        getDoc(doc(db, "users", user.uid)).then((docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          }
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
        router.replace('/login');
      }
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (description && description.length > 30) {
      const handler = setTimeout(() => {
        startCategorizing(async () => {
          try {
            const result = await autoCategorizeGrievance({ description: description });
            form.setValue("category", result.suggestedCategory, { shouldValidate: true });
            toast({ title: "AI Suggestion", description: `We've suggested a category based on your description.` });
          } catch (error) {
            console.error("AI categorization failed:", error);
            // Don't show a toast here to avoid bothering the user if the AI is unavailable.
            // The user can still select a category manually.
          }
        });
      }, 1000);

      return () => clearTimeout(handler);
    }
  }, [description, form, toast]);

  useEffect(() => {
    let stream: MediaStream;
    if (isCameraOpen) {
      const getCameraStream = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error) {
          console.error("Error accessing rear camera, trying default:", error);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
            }
          } catch (err) {
            console.error("Error accessing camera:", err);
            toast({
              variant: "destructive",
              title: "Camera Access Denied",
              description: "Please enable camera permissions in your browser settings.",
            });
            setIsCameraOpen(false);
          }
        }
      };
      getCameraStream();
      return () => {
        stream?.getTracks().forEach((track) => track.stop());
      };
    }
  }, [isCameraOpen, toast]);

  useEffect(() => {
    let stream: MediaStream;
    if (isRecorderOpen) {
      const getCameraAndMicStream = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: true,
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.muted = true; // Mute preview to avoid feedback
          }

          mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'video/webm' });
          recordedChunksRef.current = [];

          mediaRecorderRef.current.ondataavailable = (event) => {
            if (event.data.size > 0) {
              recordedChunksRef.current.push(event.data);
            }
          };

          mediaRecorderRef.current.onstop = () => {
            const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
            const url = URL.createObjectURL(blob);
            setRecordedVideo(url);
            recordedChunksRef.current = [];
          };

        } catch (error) {
          console.error("Error accessing camera/mic:", error);
          toast({
            variant: "destructive",
            title: "Device Access Denied",
            description: "Please enable camera and microphone permissions in your browser settings.",
          });
          setIsRecorderOpen(false);
        }
      };
      getCameraAndMicStream();
      
      return () => {
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
        }
      };
    } else {
        if (recordedVideo) URL.revokeObjectURL(recordedVideo);
        setRecordedVideo(null);
        setIsRecording(false);
    }
  }, [isRecorderOpen, toast]);

  useEffect(() => {
    // Cleanup function to stop recognition if the component unmounts
    return () => {
      speechRecognitionRef.current?.stop();
    };
  }, []);

  const handleToggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast({
        variant: "destructive",
        title: "Browser Not Supported",
        description: "Your browser does not support speech-to-text.",
      });
      return;
    }
    
    if (speechRecognitionRef.current && isListening) {
        speechRecognitionRef.current.stop();
        return;
    }

    if (!speechRecognitionRef.current) {
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => {
            setIsListening(false);
            speechRecognitionRef.current = null;
        };
        recognition.onerror = (event) => {
            let errorMessage = "An unknown error occurred.";
            if (event.error === 'no-speech') {
                errorMessage = "No speech was detected. Please try again."
            } else if (event.error === 'not-allowed') {
                errorMessage = "Microphone access was denied. Please enable it in your browser settings."
            }
            toast({
                variant: "destructive",
                title: "Speech Recognition Failed",
                description: errorMessage,
            });
            setIsListening(false);
            speechRecognitionRef.current = null;
        };
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            const currentDescription = form.getValues('description') || '';
            form.setValue('description', (currentDescription ? currentDescription + ' ' : '') + transcript, { shouldValidate: true });
        };
        speechRecognitionRef.current = recognition;
    }

    speechRecognitionRef.current.start();
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
      const dataUrl = canvas.toDataURL("image/jpeg");
      form.setValue("photo", dataUrl, { shouldValidate: true });
      setIsCameraOpen(false);
    }
  };

  const handleStartRecording = () => {
    if (mediaRecorderRef.current?.state === 'inactive') {
      mediaRecorderRef.current.start();
      setIsRecording(true);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSaveVideo = () => {
    if (recordedVideo) {
      fetch(recordedVideo)
        .then(res => res.blob())
        .then(blob => {
            const reader = new FileReader();
            reader.onloadend = () => {
                form.setValue("video", reader.result as string, { shouldValidate: true });
            };
            reader.readAsDataURL(blob);
            URL.revokeObjectURL(recordedVideo); // Clean up blob URL
        });
      setIsRecorderOpen(false);
    }
  };
  
  const handleRetakeVideo = () => {
    if(recordedVideo) URL.revokeObjectURL(recordedVideo);
    setRecordedVideo(null);
  }

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast({
        variant: "destructive",
        title: "Geolocation Not Supported",
        description: "Your browser does not support geolocation.",
      });
      return;
    }

    setIsGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCoordinates({ lat: latitude, lng: longitude });
        try {
          const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
          if (!apiKey) {
            throw new Error("Google Maps API key is missing.");
          }
          const response = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`
          );
          const data = await response.json();
          if (data.status === "OK" && data.results[0]) {
            const address = data.results[0].formatted_address;
            form.setValue("location", address, { shouldValidate: true });
            toast({
              title: "Location Found",
              description: "Your current address has been filled in.",
            });
          } else if (data.status === "ZERO_RESULTS") {
             toast({
              variant: "destructive",
              title: "Could not find address",
              description: "We couldn't determine a specific address for your location.",
            });
          } else {
            throw new Error(data.error_message || `Geocoding failed with status: ${data.status}`);
          }
        } catch (error: any) {
          console.error("Reverse geocoding error:", error);
          toast({
            variant: "destructive",
            title: "Error Fetching Address",
            description: error.message === "Google Maps API key is missing." 
              ? "The Google Maps API key is not configured. Please contact support."
              : "Could not fetch address. Please check your connection and try again.",
          });
        } finally {
          setIsGettingLocation(false);
        }
      },
      (error) => {
        let description = "An unknown error occurred.";
        if (error.code === error.PERMISSION_DENIED) {
            description = "Please allow location access in your browser settings.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
            description = "Your location information is currently unavailable."
        }
        toast({
          variant: "destructive",
          title: "Location Access Denied",
          description: description
        });
        setIsGettingLocation(false);
      }
    );
  };

  async function handleFormSubmit(values: z.infer<typeof formSchema>) {
    if (!userProfile) {
      toast({ variant: "destructive", title: "Error", description: "Could not find user profile." });
      return;
    }

    startCheckingSimilar(async () => {
      try {
        const similar = await suggestSimilarGrievance({
          newComplaintDescription: values.description,
          newComplaintLocation: values.location || userProfile.district,
          newComplaintCategory: values.category,
        });
        setSimilarComplaints(similar);
        setStep(2);
      } catch (error) {
        console.error("Failed to check for similar grievances:", error);
        toast({ variant: "destructive", title: "AI Error", description: "Could not check for similar complaints. Proceeding to submit." });
        await handleFinalSubmit(values);
      }
    });
  }

  const handleFinalSubmit = async (values: z.infer<typeof formSchema>) => {
    const user = auth.currentUser;
    if (!user || !userProfile) {
      toast({ variant: "destructive", title: "Authentication Error", description: "You must be logged in to submit." });
      return;
    }
    
    setIsSubmitting(true);
    try {
      // AI Triage
      const triageResult = await triageGrievance({ description: values.description });
      
      const newComplaintRef = doc(collection(db, 'complaints'));
      const complaintId = newComplaintRef.id;

      let photoURL = null;
      if (values.photo) {
          const photoStorageRef = storageRef(storage, `complaints/${user.uid}/${complaintId}/photo.jpg`);
          await uploadString(photoStorageRef, values.photo, 'data_url');
          photoURL = await getDownloadURL(photoStorageRef);
      }

      let videoURL = null;
      if (values.video) {
          const videoStorageRef = storageRef(storage, `complaints/${user.uid}/${complaintId}/video.webm`);
          await uploadString(videoStorageRef, values.video, 'data_url');
          videoURL = await getDownloadURL(videoStorageRef);
      }
      
      const randomPart = Math.floor(100000 + Math.random() * 900000).toString();
      const generatedComplaintNumber = `CN-${randomPart}`;

      const complaintData = {
        applicationNumber: generatedComplaintNumber,
        userId: user.uid,
        userName: userProfile.fullName,
        userDistrict: userProfile.district,
        title: values.title,
        description: values.description,
        category: values.category,
        location: values.location || null,
        coordinates: coordinates,
        photoURL: photoURL,
        videoURL: videoURL,
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        // Add triage data
        priority: triageResult.priority,
        severity: triageResult.severity,
        tags: triageResult.tags,
        deadline: triageResult.suggestedDeadline,
      };

      await setDoc(newComplaintRef, complaintData);

      setDisplayComplaintNumber(generatedComplaintNumber);

      toast({
        title: "Complaint Submitted!",
        description: `Your grievance (${generatedComplaintNumber}) has been lodged.`,
        variant: "default",
      });

      if (typeof window !== "undefined") {
        localStorage.removeItem("newGrievanceFormData");
      }
      form.reset();
      setStep(3);

    } catch (error) {
      console.error("Error submitting complaint:", error);
      toast({
        variant: "destructive",
        title: "Submission Failed",
        description: "An error occurred while saving your complaint. This could be due to an AI service error or network issues. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };


  if (isLoading) {
    return (
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
             <div className="space-y-2">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-24 w-full" />
            </div>
            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                </div>
                 <div className="space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                </div>
            </div>
          </CardContent>
           <CardFooter>
             <Skeleton className="h-11 w-64" />
          </CardFooter>
        </Card>
    )
  }

  return (
      <div className="mx-auto grid w-full max-w-3xl gap-2">
        {step === 1 && (
          <Card>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)}>
                <CardHeader>
                  <CardTitle className="text-2xl">Lodge a New Complaint</CardTitle>
                  <CardDescription>
                    Fill out the details below. Our AI will assist in categorizing your issue.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Complaint Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Large pothole on Main Street" {...field} />
                        </FormControl>
                        <FormDescription>
                          A brief, clear title for your complaint.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Detailed Description</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Textarea
                              placeholder="Describe the issue in detail, or click the mic to speak..."
                              rows={6}
                              {...field}
                            />
                             <Button
                                type="button"
                                size="icon"
                                variant={isListening ? "destructive" : "outline"}
                                className="absolute bottom-2 right-2 h-8 w-8"
                                onClick={handleToggleListening}
                              >
                                {isListening ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Mic className="h-4 w-4" />
                                )}
                                <span className="sr-only">{isListening ? 'Stop listening' : 'Start listening'}</span>
                              </Button>
                          </div>
                        </FormControl>
                        <FormDescription>
                          The more detail you provide, the faster we can resolve your issue.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Location of Grievance</FormLabel>
                            <FormControl>
                                <div className="space-y-3">
                                   <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleGetLocation}
                                        disabled={isGettingLocation}
                                    >
                                        {isGettingLocation ? <Loader2 className="mr-2" /> : <MapPin className="mr-2" />}
                                        {field.value ? "Update Current Location" : "Add My Current Location"}
                                    </Button>
                                    {field.value && (
                                        <Alert>
                                            <MapPin className="h-4 w-4"/>
                                            <AlertTitle>Location Identified</AlertTitle>
                                            <AlertDescription>
                                                {field.value}
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>
                            </FormControl>
                            <FormDescription>
                                Click the button to automatically find and add your current address. This is required for map view.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Department / Category
                            {isCategorizing && <Loader2 className="h-4 w-4 animate-spin" />}
                          </FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a department or category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {grievanceCategories.map((cat) => (
                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                           <FormDescription>
                              AI will suggest a category as you type.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="photo"
                      render={() => (
                        <FormItem>
                          <FormLabel>Attach Media (Optional)</FormLabel>
                          <FormControl>
                            <div>
                              <div className="flex flex-wrap gap-4 items-start">
                                {photoValue && (
                                  <div className="relative w-40 h-40">
                                    <img src={photoValue} alt="Complaint attachment" className="rounded-md object-cover w-full h-full border" />
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="icon"
                                      className="absolute -top-2 -right-2 h-7 w-7 rounded-full"
                                      onClick={() => {
                                        form.setValue("photo", undefined);
                                        if (fileInputRef.current) fileInputRef.current.value = "";
                                      }}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                )}
                                {videoValue && (
                                  <div className="relative w-full max-w-xs">
                                    <video src={videoValue} controls className="rounded-md w-full border" />
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon"
                                        className="absolute -top-2 -right-2 h-7 w-7 rounded-full"
                                        onClick={() => form.setValue("video", undefined)}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap gap-2 mt-4">
                                <Input
                                  type="file"
                                  ref={fileInputRef}
                                  className="hidden"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onload = (loadEvent) => {
                                        const result = loadEvent.target?.result;
                                        if (typeof result === 'string') {
                                          form.setValue("photo", result, { shouldValidate: true });
                                        }
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                />
                                {!photoValue && (
                                  <>
                                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                      <Upload className="mr-2" /> Upload Photo
                                    </Button>
                                    <Button type="button" variant="outline" onClick={() => setIsCameraOpen(true)}>
                                      <Camera className="mr-2" /> Take Photo
                                    </Button>
                                  </>
                                )}
                                {!videoValue && (
                                  <Button type="button" variant="outline" onClick={() => setIsRecorderOpen(true)}>
                                    <Video className="mr-2" /> Record Video
                                  </Button>
                                )}
                              </div>
                            </div>
                          </FormControl>
                          <FormDescription>A picture and/or a short video can be very helpful.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                  <Button type="submit" disabled={isCheckingSimilar || isSubmitting}>
                    {isCheckingSimilar ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
                    Check for Similar Complaints
                  </Button>
                </CardFooter>
                 <canvas ref={canvasRef} className="hidden" />

                 <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
                    <DialogContent className="sm:max-w-[625px]">
                        <DialogHeader>
                            <DialogTitle>Live Camera</DialogTitle>
                            <DialogDescription>
                                Position the issue in the frame and click capture.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="relative bg-black rounded-md">
                            <video ref={videoRef} className="w-full h-auto rounded-md" autoPlay playsInline muted />
                        </div>
                        <DialogFooter className="sm:justify-center">
                            <Button type="button" size="lg" onClick={handleCapture}>
                                <Camera className="mr-2"/> Capture
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={isRecorderOpen} onOpenChange={setIsRecorderOpen}>
                    <DialogContent className="sm:max-w-[625px]">
                        <DialogHeader>
                            <DialogTitle>Live Video Recorder</DialogTitle>
                            <DialogDescription>
                                Record a short video of the issue. Press Start to begin recording.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="relative bg-black rounded-md">
                            {recordedVideo ? (
                                <video src={recordedVideo} controls autoPlay className="w-full h-auto rounded-md" />
                            ) : (
                                <>
                                    <video ref={videoRef} className="w-full h-auto rounded-md" autoPlay playsInline muted />
                                    {isRecording && (
                                        <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 text-white py-1 px-2 rounded-md">
                                            <Circle className="h-3 w-3 fill-red-500 text-red-500 animate-pulse" />
                                            <span>Recording...</span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                        <DialogFooter className="sm:justify-center gap-2 pt-4">
                            {recordedVideo ? (
                                <>
                                    <Button type="button" size="lg" onClick={handleSaveVideo}>
                                        <Check className="mr-2"/> Save Video
                                    </Button>
                                     <Button type="button" size="lg" variant="outline" onClick={handleRetakeVideo}>
                                        <Video className="mr-2"/> Record Again
                                    </Button>
                                </>
                            ) : isRecording ? (
                                 <Button type="button" size="lg" variant="destructive" onClick={handleStopRecording}>
                                    <div className="h-4 w-4 rounded-sm bg-white mr-2" /> Stop Recording
                                </Button>
                            ) : (
                                <Button type="button" size="lg" onClick={handleStartRecording}>
                                    <Circle className="mr-2 h-4 w-4 fill-red-500 text-red-500"/> Start Recording
                                </Button>
                            )}
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
              </form>
            </Form>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Review Similar Complaints</CardTitle>
              <CardDescription>
                We found existing complaints that seem similar to yours. Please review them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {similarComplaints.length > 0 ? (
                  <div className="space-y-4">
                      <Alert>
                          <Bot className="h-4 w-4" />
                          <AlertTitle>Save Time!</AlertTitle>
                          <AlertDescription>
                              Upvoting an existing complaint adds your voice to it, increasing its priority. This is often faster than creating a new one.
                          </AlertDescription>
                      </Alert>
                      <div className="space-y-4 rounded-lg border p-4 max-h-[400px] overflow-y-auto">
                          {similarComplaints.map((complaint) => (
                              <div key={complaint.id} className="p-4 border-b last:border-b-0">
                                  <p className="text-sm text-muted-foreground"><span className="font-bold text-primary">{complaint.category}</span> in <span className="font-semibold">{complaint.location}</span></p>
                                  <p className="font-medium mt-1">{complaint.description}</p>
                                  <p className="text-xs text-blue-600 mt-2 italic"><b>AI's reason for similarity:</b> {complaint.reasonForSimilarity}</p>
                                  <Button variant="outline" size="sm" className="mt-3">
                                      <ThumbsUp className="mr-2 h-4 w-4" /> Upvote this Complaint
                                  </Button>
                              </div>
                          ))}
                      </div>
                  </div>
              ) : (
                  <Alert>
                      <AlertTitle>No Similar Complaints Found</AlertTitle>
                      <AlertDescription>
                          We didn't find any existing issues that match yours. You can proceed with lodging your new complaint.
                      </AlertDescription>
                  </Alert>
              )}
            </CardContent>
            <CardFooter className="flex justify-between border-t px-6 py-4">
              <Button variant="outline" onClick={() => setStep(1)} disabled={isSubmitting}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Edit
              </Button>
              <Button onClick={() => handleFinalSubmit(form.getValues())} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                Continue and Lodge New Complaint
              </Button>
            </CardFooter>
          </Card>
        )}
        
        {step === 3 && (
          <Card>
              <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                      <Check className="h-8 w-8 text-green-600" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">Complaint Lodged Successfully!</h2>
                   {displayComplaintNumber && (
                    <p className="mt-2 text-muted-foreground">
                        Your Application Number is: <span className="font-bold text-primary">{displayComplaintNumber}</span>
                    </p>
                   )}
                  <p className="mt-1 text-muted-foreground">
                      You will receive updates in the 'My Complaints' section.
                  </p>
                  <div className="mt-6 flex justify-center gap-4">
                      <Button onClick={() => router.push('/citizen/dashboard')}>
                          Go to Dashboard
                      </Button>
                      <Button variant="outline" onClick={() => {
                          form.reset();
                          if (typeof window !== 'undefined') {
                            localStorage.removeItem('newGrievanceFormData');
                          }
                          setStep(1);
                          setDisplayComplaintNumber(null);
                        }}>
                          Lodge Another Complaint
                      </Button>
                  </div>
              </CardContent>
          </Card>
        )}
      </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { FileText, Building, CheckCircle2, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function Home() {
  const heroImage = PlaceHolderImages.find((img) => img.id === "hero-infrastructure");

  const DigitalIndiaIcon = () => (
    <svg width="256" height="256" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <path d="M16 4H8C6.89543 4 6 4.89543 6 6V18C6 19.1046 6.89543 20 8 20H16C17.1046 20 18 19.1046 18 18V6C18 4.89543 17.1046 4 16 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12 17H12.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12 4C12 4 15.5 2.5 17 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12 4C12 4 8.5 2.5 7 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19 6C20 7 21.5 9.5 22 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 6C4 7 2.5 9.5 2 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        <section className="relative w-full text-white">
          {/* Background Image and Gradient Overlay */}
          <div className="absolute inset-0">
            {heroImage && (
              <Image
                src={heroImage.imageUrl}
                alt={heroImage.description}
                data-ai-hint={heroImage.imageHint}
                fill
                className="object-cover filter blur-sm"
                priority
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-900/80 via-blue-800/70 to-indigo-900/80" />
          </div>

          <div className="relative container mx-auto px-4 md:px-6 z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center min-h-[calc(100vh-140px)] py-20">
              {/* Left Column: Text Content */}
              <div className="space-y-6 animate-in fade-in slide-in-from-left duration-700">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight">
                  Welcome to CivicConnect: <br/>
                  <span className="opacity-90">Your Digital Gateway to District Governance</span>
                </h1>
                <p className="max-w-xl text-lg sm:text-xl text-white/80">
                  Seamlessly file grievances, track applications, and access information with real-time updates.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <Button asChild size="lg" className="bg-primary text-primary-foreground h-12 px-8 font-semibold shadow-lg hover:bg-primary/90 transform hover:-translate-y-1 transition-all">
                    <Link href="/grievance/new">
                      File a New Grievance
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="border-white text-white h-12 px-8 font-semibold hover:bg-white/10 transform hover:-translate-y-1 transition-all">
                    <Link href="/login">
                      Track Application Status
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Right Column: Illustration */}
              <div className="hidden lg:flex justify-center items-center animate-in fade-in zoom-in duration-700">
                <div className="w-64 h-64 text-white/40">
                  <DigitalIndiaIcon />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full py-20 lg:py-24 bg-muted/30">
            <div className="container mx-auto px-4 md:px-6">
                <div className="flex flex-col items-center justify-center space-y-6 text-center">
                    <div className="space-y-2">
                        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">A Simple, Transparent Process</h2>
                        <p className="max-w-[700px] text-muted-foreground md:text-xl/relaxed">
                            Lodge your grievances in three easy steps and track them until resolution.
                        </p>
                    </div>
                </div>

                <div className="relative mt-16 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8">
                    <div className="absolute left-0 top-10 hidden w-full border-t-2 border-dashed border-gray-300 md:block" />
                    
                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary bg-background shadow-lg">
                            <FileText className="h-10 w-10 text-primary" />
                        </div>
                        <h3 className="mt-4 text-xl font-bold">1. Submit Details</h3>
                        <p className="mt-2 text-muted-foreground">
                            Fill out a simple form with the details of your grievance, and attach any supporting media like photos or videos.
                        </p>
                    </div>

                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary bg-background shadow-lg">
                            <Building className="h-10 w-10 text-primary" />
                        </div>
                        <h3 className="mt-4 text-xl font-bold">2. Assign to Department</h3>
                        <p className="mt-2 text-muted-foreground">
                            Our AI-powered system automatically categorizes and assigns your complaint to the correct government department.
                        </p>
                    </div>

                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary bg-background shadow-lg">
                            <CheckCircle2 className="h-10 w-10 text-primary" />
                        </div>
                        <h3 className="mt-4 text-xl font-bold">3. Real-time Resolution</h3>
                        <p className="mt-2 text-muted-foreground">
                            Track the status of your complaint in real-time from your personal dashboard and receive updates as it is resolved.
                        </p>
                    </div>
                </div>

                <div className="mx-auto mt-20 max-w-4xl">
                    <Card className="p-8 md:p-12 shadow-xl">
                        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
                            <div className="space-y-4 text-center md:text-left">
                                <h3 className="text-2xl font-bold">Ready to make a difference?</h3>
                                <p className="text-muted-foreground">
                                    Your voice matters. Submit a grievance today and help us build a better community together.
                                </p>
                                <Button asChild size="lg" className="h-12 px-8 font-semibold">
                                    <Link href="/grievance/new">
                                        File a New Complaint
                                    </Link>
                                </Button>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-bold text-center md:text-left">Already have a complaint?</h3>
                                <p className="text-muted-foreground text-center md:text-left">
                                    Enter your application number to check the latest status.
                                </p>
                                <form className="flex space-x-2">
                                    <Input
                                        type="text"
                                        placeholder="Enter Complaint ID to Track..."
                                        className="flex-1 h-12 text-base"
                                    />
                                    <Button type="submit" size="icon" className="h-12 w-12 flex-shrink-0">
                                        <Search className="h-5 w-5" />
                                        <span className="sr-only">Track Complaint</span>
                                    </Button>
                                </form>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Header } from "@/components/shared/header";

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
                  <Button asChild size="lg" className="bg-white text-primary h-12 px-8 font-semibold shadow-lg hover:bg-gray-100 transform hover:-translate-y-1 transition-all">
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
      </main>
    </div>
  );
}

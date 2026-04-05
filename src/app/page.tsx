import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Header } from "@/components/shared/header";
import { ShieldCheck, ArrowRight, CheckCircle2 } from "lucide-react";

export default function Home() {
  // Finding the high-quality landscape or portal image
  const heroImage = PlaceHolderImages.find((img) => img.id === "hero-landscape") || 
                    PlaceHolderImages.find((img) => img.id === "hero-image-1");

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative w-full py-12 md:py-24 lg:py-32 xl:py-40 overflow-hidden">
          {/* Subtle Background Decoration */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent -z-10" />
          
          <div className="container px-4 md:px-6">
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 items-center">
              
              {/* LEFT CONTENT: Text & CTAs */}
              <div className="flex flex-col justify-center space-y-8 animate-in fade-in slide-in-from-left duration-1000">
                <div className="space-y-6">
                  {/* Government Badge */}
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary ring-1 ring-inset ring-primary/20">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                    </span>
                    Government of India Initiative 🇮🇳
                  </div>

                  <h1 className="font-headline text-4xl font-extrabold tracking-tight sm:text-6xl md:text-7xl leading-[1.1]">
                    Public Grievance
                    <br />
                    <span className="text-primary italic">Redressal Portal</span>
                  </h1>

                  <p className="max-w-[600px] text-lg text-muted-foreground md:text-xl leading-relaxed">
                    A unified digital platform empowering citizens to report civic issues, 
                    track complaints in real-time, and engage with transparent governance.
                  </p>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Button asChild size="lg" className="h-12 px-8 shadow-xl hover:shadow-primary/20 transition-all hover:-translate-y-0.5">
                    <Link href="/login">
                      Lodge Complaint <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="h-12 px-8 border-primary/20 hover:bg-primary/5 transition-all">
                    <Link href="/login">Track Status</Link>
                  </Button>
                </div>

                {/* Trust Indicator Card */}
                <div className="flex items-center gap-4 rounded-xl border bg-card/50 backdrop-blur-sm p-4 shadow-sm w-fit">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Trusted Platform</p>
                    <p className="text-xs text-muted-foreground text-nowrap">Secure, Encrypted & Transparent Redressal</p>
                  </div>
                </div>
              </div>

              {/* RIGHT CONTENT: Visuals */}
              <div className="relative group animate-in fade-in zoom-in duration-1000">
                {/* Decorative glow behind image */}
                <div className="absolute -inset-4 bg-gradient-to-tr from-primary/20 to-secondary/20 rounded-[2rem] blur-2xl opacity-50 group-hover:opacity-80 transition-opacity" />
                
                <div className="relative h-[350px] w-full overflow-hidden rounded-2xl shadow-2xl md:h-[450px] lg:h-[550px] border-8 border-background">
                  {heroImage && (
                    <Image
                      alt="Digital Governance Portal"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      src={heroImage.imageUrl}
                      fill
                      priority
                    />
                  )}
                  {/* Subtle Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
                </div>

                {/* Floating "Stat" Card */}
                <div className="absolute -bottom-6 -left-6 hidden md:flex items-center gap-3 rounded-lg bg-white p-4 shadow-2xl ring-1 ring-black/5 animate-bounce-slow">
                   <div className="bg-green-100 p-2 rounded-full">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                   </div>
                   <div className="pr-4">
                      <p className="text-xs text-muted-foreground font-medium">Resolution Rate</p>
                      <p className="text-lg font-bold text-slate-900">94.2%</p>
                   </div>
                </div>
              </div>

            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

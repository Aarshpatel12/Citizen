import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Header } from "@/components/shared/header";
import { ShieldCheck } from "lucide-react";

export default function Home() {
  const heroImage = PlaceHolderImages.find((img) => img.id === "hero-landscape");

  return (
    <div className="flex min-h-dvh w-full flex-col">
      <Header />
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48">
          <div className="container px-4 md:px-6">
            <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
              <div className="relative h-[300px] w-full overflow-hidden rounded-xl shadow-2xl md:h-[400px] lg:h-[500px]">
                {heroImage && (
                  <Image
                    alt="Scenic Landscape"
                    className="object-cover"
                    src={heroImage.imageUrl}
                    data-ai-hint={heroImage.imageHint}
                    fill
                    priority
                  />
                )}
              </div>
              <div className="flex flex-col justify-center space-y-6">
                <div className="space-y-4">
                  <h1 className="font-headline text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                    Public Grievance
                    <br />
                    <span className="text-primary">Redressal Portal</span>
                  </h1>
                  <p className="max-w-[600px] text-lg text-muted-foreground md:text-xl">
                    A unified digital platform empowering citizens to report civic issues, track complaints in real-time, and engage with transparent governance.
                  </p>
                </div>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Button asChild size="lg" className="shadow-md hover:shadow-lg transition-shadow">
                    <Link href="/login">Lodge Complaint</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="shadow-sm hover:shadow-md transition-shadow">
                    <Link href="/login">Track Status</Link>
                  </Button>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-lg border bg-card p-3 text-sm font-medium">
                   <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <span>Trusted Platform – Secure & Transparent</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}





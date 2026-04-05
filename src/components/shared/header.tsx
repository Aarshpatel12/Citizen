"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LogoOfIndia } from "@/components/icons/logo-of-india";

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-20 items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-3" onClick={() => setIsMobileMenuOpen(false)}>
          <LogoOfIndia className="h-10 w-10 text-primary" />
          <div className="flex flex-col">
            <span className="font-headline text-xl font-bold leading-tight">CivicConnect Portal</span>
            <span className="text-sm text-muted-foreground">Ministry of Public Grievances</span>
          </div>
        </Link>

        {/* Mobile Navigation */}
        <div className="md:hidden">
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px]">
              <nav className="flex h-full flex-col p-6">
                <Link href="/" className="mb-8 flex items-center gap-2" onClick={() => setIsMobileMenuOpen(false)}>
                  <LogoOfIndia className="h-6 w-6 text-primary" />
                  <span className="font-bold">CivicConnect Portal</span>
                </Link>
                <div className="flex flex-col gap-4">
                  <Button asChild variant="default" onClick={() => setIsMobileMenuOpen(false)} size="lg">
                    <Link href="/login">Login / Register</Link>
                  </Button>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-4 md:flex">
          <Button asChild size="lg">
            <Link href="/login">Login / Register</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

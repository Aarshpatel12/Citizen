import { PlaceHolderImages } from "@/lib/placeholder-images";
import { cn } from "@/lib/utils";
import Image from "next/image";

/**
 * LogoOfIndia component that renders the official emblem of India.
 * Pulls the image source from the centralized placeholder-images library.
 */
export function LogoOfIndia({ className, ...props }: React.ComponentProps<"div">) {
  const emblem = PlaceHolderImages.find((img) => img.id === "indian emblem");
  
  if (!emblem) {
    return null;
  }

  return (
    <div className={cn("relative flex items-center justify-center", className)} {...props}>
      <Image
        src={emblem.imageUrl}
        alt={emblem.description}
        data-ai-hint={emblem.imageHint}
        width={128}
        height={128}
        className="h-full w-full object-contain"
        priority
      />
    </div>
  );
}

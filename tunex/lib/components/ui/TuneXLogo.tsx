import { cn } from "@/lib/utils";
import Image from "next/image";

interface TuneXLogoProps {
  className?: string;
  size?: number;
  priority?: boolean;
}

export function TuneXLogo({
  className,
  size = 32,
  priority = false,
}: TuneXLogoProps) {
  return (
    <Image
      src="/logo.png"
      alt="TuneX Logo"
      width={size}
      height={size}
      className={cn("inline-block shrink-0 rounded-xl object-contain", className)}
      priority={priority}
    />
  );
}

export default TuneXLogo;
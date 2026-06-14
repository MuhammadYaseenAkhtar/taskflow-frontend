import { Input as InputPrimitive } from "@base-ui/react";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: InputPrimitive.Props) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground/70 dark:placeholder:text-muted-foreground/40 selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input dark:data-[disabled]:bg-muted/50 data-[disabled]:text-muted-foreground/70 data-[disabled]:opacity-100 flex h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm shadow-xs transition-[color,box-shadow,background-color] outline-none file:inline-flex file:h-full file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed",
        className
      )}
      {...props}
    />
  );
}

export { Input };

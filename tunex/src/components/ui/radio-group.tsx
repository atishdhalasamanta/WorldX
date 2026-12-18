import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const radioVariants = cva(
  "aspect-square h-4 w-4 rounded-full border border-[#263451] bg-[#111A32] text-[#06B6D4] ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
);

interface RadioGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}

interface RadioGroupContextValue {
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue>({});

function useRadioGroup() {
  return React.useContext(RadioGroupContext);
}

const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ className, value, onValueChange, disabled, children, ...props }, ref) => {
    return (
      <RadioGroupContext.Provider value={{ value, onValueChange, disabled }}>
        <div
          ref={ref}
          role="radiogroup"
          data-value={value}
          data-disabled={disabled}
          className={cn("grid gap-2", className)}
          {...props}
        >
          {children}
        </div>
      </RadioGroupContext.Provider>
    );
  }
);
RadioGroup.displayName = "RadioGroup";

interface RadioGroupItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick">,
    VariantProps<typeof radioVariants> {
  value: string;
}

const RadioGroupItem = React.forwardRef<HTMLButtonElement, RadioGroupItemProps>(
  ({ className, value, disabled, ...props }, ref) => {
    const { value: selectedValue, onValueChange, disabled: groupDisabled } = useRadioGroup();
    const checked = selectedValue === value;
    const isDisabled = disabled || groupDisabled;

    return (
      <button
        ref={ref}
        type="button"
        role="radio"
        aria-checked={checked}
        disabled={isDisabled}
        onClick={() => onValueChange?.(value)}
        className={cn(
          radioVariants(),
          checked && "border-[#06B6D4] bg-[#06B6D4]/15 shadow-[0_0_8px_rgba(6,182,212,0.35)]",
          className
        )}
        {...props}
      >
        {checked && (
          <span className="flex items-center justify-center">
            <span className="size-2 rounded-full bg-[#06B6D4] shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
          </span>
        )}
      </button>
    );
  }
);
RadioGroupItem.displayName = "RadioGroupItem";

export { RadioGroup, RadioGroupItem };

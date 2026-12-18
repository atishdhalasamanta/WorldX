import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface AccordionContextValue {
  openItems: Set<string>;
  toggle: (id: string) => void;
  type: "single" | "multiple";
}

const AccordionContext = React.createContext<AccordionContextValue>({
  openItems: new Set(),
  toggle: () => {},
  type: "single",
});

interface AccordionProps {
  type?: "single" | "multiple";
  collapsible?: boolean;
  children: React.ReactNode;
  className?: string;
  defaultValue?: string | string[];
}

function Accordion({ type = "single", children, className, defaultValue }: AccordionProps) {
  const [openItems, setOpenItems] = React.useState<Set<string>>(() => {
    if (Array.isArray(defaultValue)) return new Set(defaultValue);
    if (defaultValue) return new Set([defaultValue]);
    return new Set();
  });

  const toggle = React.useCallback((id: string) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (type === "single") next.clear();
        next.add(id);
      }
      return next;
    });
  }, [type]);

  return (
    <AccordionContext.Provider value={{ openItems, toggle, type }}>
      <div className={cn("space-y-2.5", className)}>{children}</div>
    </AccordionContext.Provider>
  );
}

interface AccordionItemProps {
  value: string;
  children: React.ReactNode;
  className?: string;
}

function AccordionItem({ value, children, className }: AccordionItemProps) {
  return (
    <div
      data-value={value}
      className={cn(
        "rounded-2xl border border-[#263451] bg-[#0D1426]/80 px-4 py-1 transition-all duration-200 hover:border-[#06B6D4]/30 backdrop-blur-md",
        className
      )}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, { value } as Record<string, unknown>);
        }
        return child;
      })}
    </div>
  );
}

interface AccordionTriggerProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  value?: string;
}

function AccordionTrigger({ children, className, onClick, value }: AccordionTriggerProps) {
  const { toggle, openItems } = React.useContext(AccordionContext);
  const isOpen = openItems.has(value || "");

  return (
    <button
      type="button"
      onClick={() => {
        toggle(value || "");
        onClick?.();
      }}
      aria-expanded={isOpen}
      className={cn(
        "flex w-full items-center justify-between py-3.5 text-sm font-semibold text-[#F8FAFC] transition-all hover:text-[#06B6D4] group",
        className
      )}
    >
      <span className="flex items-center gap-2 text-left">{children}</span>
      <ChevronDown
        className={cn(
          "size-4 shrink-0 text-[#8291AA] transition-transform duration-300 ease-out group-hover:text-[#06B6D4]",
          isOpen && "rotate-180 text-[#06B6D4]"
        )}
      />
    </button>
  );
}

interface AccordionContentProps {
  children: React.ReactNode;
  className?: string;
  value?: string;
}

function AccordionContent({ children, className, value }: AccordionContentProps) {
  const { openItems } = React.useContext(AccordionContext);
  const isOpen = openItems.has(value || "");

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "overflow-hidden pb-3.5 pt-0.5 text-xs sm:text-sm text-[#8291AA] leading-relaxed animate-in fade-in-50 duration-200",
        className
      )}
    >
      {children}
    </div>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };

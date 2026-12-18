import React, { Fragment } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: { label: string; href?: string }[];
  actions?: React.ReactNode;
  className?: string;
}

export function AdminPageHeader({
  title,
  description,
  breadcrumb,
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn("mb-6 sm:mb-8", className)}
    >
      {breadcrumb && breadcrumb.length > 0 && (
        <Breadcrumb className="mb-3 text-xs">
          <BreadcrumbList>
            {breadcrumb.map((item, index) => (
              <Fragment key={index}>
                {index > 0 && <BreadcrumbSeparator className="text-cyan-500/40 [&>svg]:size-3" />}
                <BreadcrumbItem>
                  {item.href ? (
                    <BreadcrumbLink asChild>
                      <Link href={item.href} className="text-slate-400 hover:text-cyan-300 transition-colors">
                        {item.label}
                      </Link>
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage className="text-cyan-300 font-medium">
                      {item.label}
                    </BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-slate-100 via-cyan-100 to-cyan-300 bg-clip-text text-transparent">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-slate-400 mt-1.5 max-w-2xl leading-relaxed font-sans">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2.5 shrink-0 flex-wrap">{actions}</div>}
      </div>
    </motion.div>
  );
}

export default AdminPageHeader;

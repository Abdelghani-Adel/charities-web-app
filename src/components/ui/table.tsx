"use client"

import * as React from "react"
import { cn } from "cn"

/**
 * Marks a table that fits its place. Only those can keep their headings in sight while the page
 * scrolls: what scrolls sideways by itself holds them back.
 */
function watchWidth(container: HTMLDivElement | null) {
  if (!container || !("ResizeObserver" in window)) return
  const observer = new ResizeObserver(() =>
    container.toggleAttribute("data-fits", container.scrollWidth <= container.clientWidth)
  )
  observer.observe(container)
  // The rows can widen it too
  if (container.firstElementChild) observer.observe(container.firstElementChild)
  return () => observer.disconnect()
}

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div
      ref={watchWidth}
      data-slot="table-container"
      className="group/table @container relative w-full overflow-x-auto data-fits:overflow-visible"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-primary-soft/35 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 bg-muted group-data-fits/table:sticky group-data-fits/table:top-0 group-data-fits/table:z-10 group-data-fits/table:shadow-[inset_0_-1px_var(--border)] print:static! px-3 first:ps-6 last:pe-6 text-start align-middle text-xs font-semibold whitespace-nowrap text-muted-foreground [&:has([role=checkbox])]:pe-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, children, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "px-3 py-3 first:ps-6 last:pe-6 align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0",
        className
      )}
      {...props}
    >
      {/* What an empty table says: in the middle of what is seen of it, not of its whole width */}
      {props.colSpan ? (
        <div className="sticky start-6 w-[calc(100cqw-3rem)]">{children}</div>
      ) : (
        children
      )}
    </td>
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}

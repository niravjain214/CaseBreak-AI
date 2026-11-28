import * as React from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

interface DockItem {
  icon: LucideIcon | React.ComponentType<{ className?: string }>
  label: string
  active?: boolean
  onClick?: () => void
}

interface DockProps {
  className?: string
  items: DockItem[]
}

interface DockIconButtonProps {
  icon: LucideIcon | React.ComponentType<{ className?: string }>
  label: string
  active?: boolean
  onClick?: () => void
  className?: string
}

const floatingAnimation = {
  initial: { y: 0 },
  animate: {
    y: [-2, 2, -2],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
  },
}

const DockIconButton = React.forwardRef<HTMLButtonElement, DockIconButtonProps>(
  ({ icon: Icon, label, active, onClick, className }, ref) => {
    return (
      <motion.button
        ref={ref}
        type="button"
        whileHover={{ scale: 1.1, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative group flex items-center gap-2 p-3 rounded-xl transition-colors",
          active
            ? "bg-[#4B315E] text-white shadow-md"
            : "text-[var(--cb-text)] hover:bg-[#4B315E]/10 hover:text-[#4B315E]",
          className
        )}
      >
        <Icon
          className={cn(
            "w-5 h-5 transition-colors",
            active ? "text-white" : "text-[var(--cb-text)] group-hover:text-[#4B315E]"
          )}
        />
        <span
          className={cn(
            "absolute -top-9 left-1/2 -translate-x-1/2",
            "px-2.5 py-1 rounded-md text-xs font-medium",
            active
              ? "bg-[#4B315E] text-white"
              : "bg-[var(--cb-surface)] text-[var(--cb-text)] border border-[var(--cb-border)]",
            "opacity-0 group-hover:opacity-100 shadow-sm",
            "transition-opacity whitespace-nowrap pointer-events-none"
          )}
        >
          {label}
        </span>
      </motion.button>
    )
  }
)
DockIconButton.displayName = "DockIconButton"

const Dock = React.forwardRef<HTMLDivElement, DockProps>(
  ({ items, className }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("w-full flex items-center justify-center p-2 pointer-events-none", className)}
      >
        <motion.div
          initial="initial"
          animate="animate"
          variants={floatingAnimation}
          className={cn(
            "pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 p-2 rounded-2xl",
            "backdrop-blur-lg border shadow-lg",
            "bg-[var(--cb-surface)]/95 border-[var(--cb-border)]",
            "hover:shadow-xl transition-shadow duration-300"
          )}
        >
          {items.map((item) => (
            <DockIconButton key={item.label} {...item} />
          ))}
        </motion.div>
      </div>
    )
  }
)
Dock.displayName = "Dock"

export { Dock }


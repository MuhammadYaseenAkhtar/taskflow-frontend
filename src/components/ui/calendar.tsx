import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

/**
 * Calendar component wrapping react-day-picker v10.
 *
 * Uses the built-in `.rdp-*` CSS for layout with CSS variable
 * overrides to match the shadcn/base-nova theme.
 */
function Calendar({
  className,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      data-slot="calendar"
      showOutsideDays={showOutsideDays}
      className={cn(
        "rdp-root",
        "[--rdp-accent-color:var(--primary)]",
        "[--rdp-accent-background-color:var(--primary)]",
        "[--rdp-day_width:36px]",
        "[--rdp-day_height:36px]",
        "[--rdp-day_button-border:none]",
        "[--rdp-selected-border:none]",
        "[--rdp-outside-opacity:0.4]",
        "[--rdp-disabled-opacity:0.3]",
        "[--rdp-today-color:var(--primary)]",
        className,
      )}
      {...props}
    />
  );
}

export { Calendar };

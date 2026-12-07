import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  Filter,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib";

const ICON_MAP = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "git-branch": GitBranch,
  briefcase: Briefcase,
  "phone-call": PhoneCall,
  phone: Phone,
  "phone-off": PhoneOff,
  "check-square": CheckSquare,
  "calendar-clock": CalendarClock,
  calendar: Calendar,
  bell: Bell,
  "bar-chart": BarChart3,
  settings: Settings,
  "shield-check": ShieldCheck,
  search: Search,
  plus: Plus,
  filter: Filter,
  refresh: RefreshCw,
  download: Download,
  check: Check,
  "check-circle": CheckCircle2,
  clock: Clock,
  close: X,
  menu: Menu,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "arrow-up-right": ArrowUpRight,
  logout: LogOut,
  eye: Eye,
  "eye-off": EyeOff,
  sparkles: Sparkles,
  "user-check": UserCheck,
} as const;

export type IconName = keyof typeof ICON_MAP;

interface IconProps {
  name: string;
  className?: string;
  size?: number;
}

export function Icon({ name, className, size = 18 }: IconProps) {
  const key = (name in ICON_MAP ? name : "sparkles") as IconName;
  const Component = ICON_MAP[key];
  return <Component size={size} className={cn("shrink-0", className)} aria-hidden="true" />;
}

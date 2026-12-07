import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  Filter,
  GitBranch,
  Inbox,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib";

const ICON_MAP = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "user-plus": UserPlus,
  "git-branch": GitBranch,
  briefcase: Briefcase,
  building: Building2,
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
  "search-x": SearchX,
  inbox: Inbox,
  plus: Plus,
  filter: Filter,
  "sliders-horizontal": SlidersHorizontal,
  refresh: RefreshCw,
  download: Download,
  check: Check,
  "check-circle": CheckCircle2,
  circle: Circle,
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
  "file-text": FileText,
  "trending-up": TrendingUp,
  info: Info,
  mail: Mail,
  "user-check": UserCheck,
} as const;

export type IconName = keyof typeof ICON_MAP;

interface IconProps {
  name: IconName | string;
  className?: string;
  size?: number;
  strokeWidth?: number;
}

export function Icon({ name, className, size = 18, strokeWidth = 1.75 }: IconProps) {
  const key = (name in ICON_MAP ? name : "circle") as IconName;
  const Component = ICON_MAP[key];
  return <Component size={size} strokeWidth={strokeWidth} className={cn("shrink-0", className)} aria-hidden="true" />;
}

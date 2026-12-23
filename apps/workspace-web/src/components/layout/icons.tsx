"use client";

import {
  Activity, Blocks, BookOpen, Bot, Building2, CalendarCheck, CalendarClock, CalendarDays, Car,
  ChartGantt, ChartNoAxesCombined, CheckCheck, Clock3, Database, FileDown, FilePenLine, Files,
  FileSearch, Folders, GraduationCap, Inbox, LayoutGrid, Library, MessageSquarePlus, MessagesSquare,
  MonitorCog, Newspaper, Package, PackageSearch, Plug, Plus, Radio, ReceiptText, RefreshCw, Search,
  ShieldAlert, ShieldCheck, Signature, SlidersHorizontal, Sparkles, SquareCheckBig, Sun, UserCog,
  Users, Wallet, Workflow, type LucideIcon, type LucideProps,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  Activity, Blocks, BookOpen, Bot, Building2, CalendarCheck, CalendarClock, CalendarDays, Car,
  ChartGantt, ChartNoAxesCombined, CheckCheck, Clock3, Database, FileDown, FilePenLine, Files,
  FileSearch, Folders, GraduationCap, Inbox, LayoutGrid, Library, MessageSquarePlus, MessagesSquare,
  MonitorCog, Newspaper, Package, PackageSearch, Plug, Plus, Radio, ReceiptText, RefreshCw, Search,
  ShieldAlert, ShieldCheck, Signature, SlidersHorizontal, Sparkles, SquareCheckBig, Sun, UserCog,
  Users, Wallet, Workflow,
};

export function AppIcon({ name, ...p }: { name: string } & LucideProps) {
  const Cmp = MAP[name] ?? LayoutGrid;
  return <Cmp {...p} />;
}

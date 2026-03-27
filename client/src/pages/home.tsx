import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { type Issue, CATEGORIES, URGENCY_LEVELS } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MapPin, Clock, Plus, Zap, SlidersHorizontal, ImageIcon, LogOut, User, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useUser, useLogout } from "@/hooks/use-user";

const URGENCY_CONFIG: Record<string, { label: string; border: string; badge: string }> = {
  critical: { label: "Critical", border: "border-l-red-500", badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  high: { label: "High", border: "border-l-orange-500", badge: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  medium: { label: "Medium", border: "border-l-yellow-500", badge: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  low: { label: "Low", border: "border-l-green-500", badge: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  open: { label: "Open", color: "text-blue-600 dark:text-blue-400" },
  "in-progress": { label: "In Progress", color: "text-purple-600 dark:text-purple-400" },
  resolved: { label: "Resolved", color: "text-gray-400 dark:text-gray-500" },
};

function timeAgo(date: string | Date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function UserMenu() {
  const { user } = useUser();
  const logout = useLogout();

  if (!user) {
    return (
      <Link href="/login">
        <Button data-testid="button-login" variant="outline" size="sm" className="h-8 text-sm px-3">
          Sign In
        </Button>
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          data-testid="button-user-menu"
          className="flex items-center gap-2 h-8 px-2.5 rounded-lg border border-border bg-card hover:bg-muted transition-colors text-sm font-medium"
        >
          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
            <span className="text-[10px] font-bold text-primary-foreground">{user.displayName[0].toUpperCase()}</span>
          </div>
          <span className="max-w-[100px] truncate">{user.displayName}</span>
          <ChevronDown className="w-3 h-3 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <div className="px-2 py-1.5">
          <p className="text-xs font-medium">{user.displayName}</p>
          <p className="text-xs text-muted-foreground">@{user.username}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/?tab=mine" className="flex items-center gap-2 cursor-pointer">
            <User className="w-3.5 h-3.5" />
            My Issues
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-testid="button-logout"
          className="text-destructive focus:text-destructive cursor-pointer flex items-center gap-2"
          onClick={() => logout.mutate()}
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function IssueCard({ issue }: { issue: Issue }) {
  const urgency = URGENCY_CONFIG[issue.urgency] ?? URGENCY_CONFIG.low;
  const status = STATUS_CONFIG[issue.status] ?? STATUS_CONFIG.open;

  return (
    <Link href={`/issues/${issue.id}`}>
      <div
        data-testid={`card-issue-${issue.id}`}
        className={`group cursor-pointer bg-card rounded-xl border border-border border-l-4 ${urgency.border} hover:shadow-md transition-all duration-200 overflow-hidden`}
      >
        {issue.imageData && (
          <div className="h-36 overflow-hidden">
            <img
              src={issue.imageData}
              alt="Issue photo"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        )}
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 data-testid={`text-issue-title-${issue.id}`} className="font-semibold text-sm leading-snug line-clamp-2 flex-1">
              {issue.title}
            </h3>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${urgency.badge}`}>
              {urgency.label}
            </span>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{issue.description}</p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[140px]">{issue.location}</span>
            </span>
            <span className="flex items-center gap-1 ml-auto shrink-0">
              <Clock className="w-3 h-3" />
              {timeAgo(issue.createdAt)}
            </span>
          </div>
          <div className="flex items-center gap-2 pt-0.5 border-t border-border">
            <Badge variant="secondary" className="text-xs capitalize px-2 py-0">{issue.category}</Badge>
            <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
            {issue.imageData && <ImageIcon className="w-3 h-3 text-muted-foreground ml-auto" />}
            <span className="text-xs text-muted-foreground ml-auto truncate max-w-[100px]">by {issue.authorName}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [tab, setTab] = useState<"all" | "mine">("all");
  const { user } = useUser();

  const { data: allIssues = [], isLoading: allLoading } = useQuery<Issue[]>({
    queryKey: ["/api/issues"],
  });

  const { data: myIssues = [], isLoading: myLoading } = useQuery<Issue[]>({
    queryKey: ["/api/issues/mine"],
    enabled: !!user && tab === "mine",
  });

  const sourceIssues = tab === "mine" ? myIssues : allIssues;
  const isLoading = tab === "mine" ? myLoading : allLoading;

  const filtered = sourceIssues.filter((issue) => {
    if (urgencyFilter !== "all" && issue.urgency !== urgencyFilter) return false;
    if (categoryFilter !== "all" && issue.category !== categoryFilter) return false;
    return true;
  });

  const openCount = allIssues.filter((i) => i.status === "open").length;
  const criticalCount = allIssues.filter((i) => i.urgency === "critical" && i.status === "open").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-base tracking-tight">FixItNow</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/post">
              <Button data-testid="button-post-issue" size="sm" className="gap-1.5 h-8 text-sm px-3">
                <Plus className="w-3.5 h-3.5" />
                Post Issue
              </Button>
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-lg font-bold">Nearby Issues</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {openCount} open {openCount === 1 ? "issue" : "issues"}
              {criticalCount > 0 && (
                <span className="text-red-500 font-medium"> · {criticalCount} critical</span>
              )}
            </p>
          </div>
        </div>

        {user && (
          <div className="flex gap-1 bg-muted/50 rounded-lg p-1">
            <button
              data-testid="tab-all-issues"
              onClick={() => setTab("all")}
              className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-colors ${tab === "all" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              All Issues
            </button>
            <button
              data-testid="tab-my-issues"
              onClick={() => setTab("mine")}
              className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-colors ${tab === "mine" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              My Issues
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
            <SelectTrigger data-testid="select-urgency-filter" className="h-8 text-xs w-[130px]">
              <SelectValue placeholder="All urgencies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All urgencies</SelectItem>
              {URGENCY_LEVELS.map((u) => (
                <SelectItem key={u} value={u} className="capitalize">{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger data-testid="select-category-filter" className="h-8 text-xs w-[140px]">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto">
              <Zap className="w-7 h-7 text-muted-foreground opacity-50" />
            </div>
            <div>
              <p className="font-semibold text-foreground">
                {tab === "mine" ? "You haven't posted any issues yet" : "No issues found"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {tab === "mine" ? "Post your first issue to get help" : "Your community looks good right now"}
              </p>
            </div>
            <Link href="/post">
              <Button variant="outline" size="sm" className="mt-2">Post an issue</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

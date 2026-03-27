import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { type Issue, type Response, insertResponseSchema, STATUSES } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, MapPin, Clock, User, Zap, Loader2, MessageSquare, HandHelping, CheckCircle2, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";

const URGENCY_CONFIG: Record<string, { label: string; border: string; badge: string }> = {
  critical: { label: "Critical", border: "border-l-red-500", badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  high: { label: "High", border: "border-l-orange-500", badge: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  medium: { label: "Medium", border: "border-l-yellow-500", badge: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  low: { label: "Low", border: "border-l-green-500", badge: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  "in-progress": "In Progress",
  resolved: "Resolved",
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

const responseFormSchema = insertResponseSchema.omit({ issueId: true });
type ResponseFormData = z.infer<typeof responseFormSchema>;

export default function IssueDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: issue, isLoading: issueLoading } = useQuery<Issue>({
    queryKey: ["/api/issues", id],
    queryFn: () => fetch(`/api/issues/${id}`).then((r) => r.json()),
  });

  const { data: responses = [], isLoading: responsesLoading } = useQuery<Response[]>({
    queryKey: ["/api/issues", id, "responses"],
    queryFn: () => fetch(`/api/issues/${id}/responses`).then((r) => r.json()),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => apiRequest("PATCH", `/api/issues/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/issues", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/issues/mine"] });
      toast({ title: "Status updated" });
    },
  });

  const form = useForm<ResponseFormData>({
    resolver: zodResolver(responseFormSchema),
    defaultValues: { message: "", helperName: user?.displayName ?? "" },
  });

  const responseMutation = useMutation({
    mutationFn: (data: ResponseFormData) =>
      apiRequest("POST", `/api/issues/${id}/responses`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/issues", id, "responses"] });
      form.reset({ message: "", helperName: user?.displayName ?? "" });
      toast({ title: "Response sent!", description: "The person will see your offer to help." });
    },
    onError: async (err: any) => {
      const msg = await err.response?.json().catch(() => ({}));
      if (err.response?.status === 401) {
        toast({ title: "Sign in to respond", description: "You need an account to offer help.", variant: "destructive" });
      } else {
        toast({ title: msg?.message || "Failed to send response", variant: "destructive" });
      }
    },
  });

  if (issueLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <p>Issue not found.</p>
        <Link href="/"><Button variant="outline" size="sm">Back to feed</Button></Link>
      </div>
    );
  }

  const urgency = URGENCY_CONFIG[issue.urgency] ?? URGENCY_CONFIG.low;
  const isOwner = user && issue.authorId === user.id;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/">
            <Button data-testid="button-back" variant="ghost" size="icon" className="h-8 w-8 -ml-1">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-bold text-base tracking-tight">FixItNow</span>
          </div>
          {isOwner && (
            <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Your issue
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {issue.imageData && (
          <div className="rounded-xl overflow-hidden border border-border">
            <img src={issue.imageData} alt="Issue photo" data-testid="img-issue-photo" className="w-full max-h-72 object-cover" />
          </div>
        )}

        <div className={`bg-card rounded-xl border border-border border-l-4 ${urgency.border} p-4 space-y-3`}>
          <div className="flex items-start justify-between gap-2">
            <h1 data-testid="text-issue-title" className="text-lg font-bold leading-snug flex-1">{issue.title}</h1>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${urgency.badge}`}>{urgency.label}</span>
          </div>

          <p data-testid="text-issue-description" className="text-sm text-muted-foreground leading-relaxed">{issue.description}</p>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span data-testid="text-issue-location" className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> {issue.location}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {timeAgo(issue.createdAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> {issue.authorName}
              {isOwner && <span className="text-primary font-medium">(you)</span>}
            </span>
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-border">
            <Badge variant="secondary" className="capitalize text-xs">{issue.category}</Badge>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-muted-foreground">Status:</span>
              <Select
                value={issue.status}
                onValueChange={(val) => statusMutation.mutate(val)}
                disabled={statusMutation.isPending || (!isOwner && !!user)}
              >
                <SelectTrigger data-testid="select-status" className="h-7 text-xs w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">
              {responses.length} {responses.length === 1 ? "Response" : "Responses"}
            </h2>
          </div>

          {responsesLoading ? (
            <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}</div>
          ) : responses.length === 0 ? (
            <div className="text-center py-8 rounded-xl border border-dashed border-border text-muted-foreground">
              <MessageSquare className="w-6 h-6 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No responses yet — be the first to help!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {responses.map((r) => (
                <Card key={r.id} data-testid={`card-response-${r.id}`} className="border border-border">
                  <CardContent className="pt-4 pb-3 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <span className="font-semibold text-sm">{r.helperName}</span>
                      {user && r.helperId === user.id && (
                        <span className="text-xs text-primary font-medium">(you)</span>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto">{timeAgo(r.createdAt)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground pl-8">{r.message}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {issue.status !== "resolved" && (
          <div className="space-y-4 pb-6">
            <div className="flex items-center gap-2">
              <HandHelping className="w-4 h-4 text-muted-foreground" />
              <h2 className="font-semibold text-sm">Offer Help</h2>
            </div>

            {!user ? (
              <div className="rounded-xl border border-dashed border-border p-5 text-center space-y-3">
                <p className="text-sm text-muted-foreground">Sign in to offer your help</p>
                <Link href="/login">
                  <Button data-testid="button-sign-in-to-help" size="sm">Sign In</Button>
                </Link>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit((data) => responseMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="helperName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Name</FormLabel>
                        <FormControl>
                          <Input
                            data-testid="input-helper-name"
                            placeholder="e.g. Jordan"
                            readOnly={!!user}
                            className={user ? "bg-muted/50 text-muted-foreground" : ""}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message</FormLabel>
                        <FormControl>
                          <Textarea
                            data-testid="input-response-message"
                            placeholder="How can you help? Share your availability, skills, or contact info..."
                            className="resize-none min-h-[80px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    data-testid="button-send-response"
                    type="submit"
                    className="w-full"
                    disabled={responseMutation.isPending}
                  >
                    {responseMutation.isPending ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending...</>
                    ) : (
                      "Send Response"
                    )}
                  </Button>
                </form>
              </Form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

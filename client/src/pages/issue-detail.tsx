import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { type Issue, type Response, insertResponseSchema } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, MapPin, Clock, User, Zap, Loader2, MessageSquare, CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { type InsertResponse, STATUSES } from "@shared/schema";

const URGENCY_CONFIG: Record<string, { label: string; color: string }> = {
  critical: { label: "Critical", color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400 border-red-200 dark:border-red-800" },
  high: { label: "High", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400 border-orange-200 dark:border-orange-800" },
  medium: { label: "Medium", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800" },
  low: { label: "Low", color: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 border-green-200 dark:border-green-800" },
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
      toast({ title: "Status updated" });
    },
  });

  const form = useForm<ResponseFormData>({
    resolver: zodResolver(responseFormSchema),
    defaultValues: { message: "", helperName: "" },
  });

  const responseMutation = useMutation({
    mutationFn: (data: ResponseFormData) =>
      apiRequest("POST", `/api/issues/${id}/responses`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/issues", id, "responses"] });
      form.reset();
      toast({ title: "Response sent!", description: "The person will see your offer to help." });
    },
    onError: () => {
      toast({ title: "Failed to send response", variant: "destructive" });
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
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Issue not found.
      </div>
    );
  }

  const urgency = URGENCY_CONFIG[issue.urgency] ?? URGENCY_CONFIG.low;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/">
            <Button data-testid="button-back" variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <span className="font-bold text-lg tracking-tight">FixItNow</span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h1 data-testid="text-issue-title" className="text-xl font-bold leading-tight">{issue.title}</h1>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border whitespace-nowrap ${urgency.color}`}>
              {urgency.label}
            </span>
          </div>

          <p data-testid="text-issue-description" className="text-muted-foreground leading-relaxed">{issue.description}</p>

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span data-testid="text-issue-location" className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              {issue.location}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {timeAgo(issue.createdAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              {issue.authorName}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="capitalize">{issue.category}</Badge>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-muted-foreground">Status:</span>
              <Select
                value={issue.status}
                onValueChange={(val) => statusMutation.mutate(val)}
                disabled={statusMutation.isPending}
              >
                <SelectTrigger data-testid="select-status" className="h-8 text-sm w-[140px]">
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

        <div className="border-t border-border" />

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold">
              {responses.length} {responses.length === 1 ? "Response" : "Responses"}
            </h2>
          </div>

          {responsesLoading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : responses.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No responses yet. Be the first to help!
            </p>
          ) : (
            <div className="space-y-3">
              {responses.map((r) => (
                <Card key={r.id} data-testid={`card-response-${r.id}`} className="border border-border">
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      <span className="font-medium text-sm">{r.helperName}</span>
                      <span className="text-xs text-muted-foreground ml-auto">{timeAgo(r.createdAt)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{r.message}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {issue.status !== "resolved" && (
          <div className="space-y-4">
            <div className="border-t border-border" />
            <h2 className="font-semibold">Offer Help</h2>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => responseMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="helperName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Name</FormLabel>
                      <FormControl>
                        <Input data-testid="input-helper-name" placeholder="e.g. Jordan" {...field} />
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
                          className="resize-none min-h-[90px]"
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
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Response"
                  )}
                </Button>
              </form>
            </Form>
          </div>
        )}
      </main>
    </div>
  );
}

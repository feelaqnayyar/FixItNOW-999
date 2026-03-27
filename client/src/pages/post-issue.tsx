import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { insertIssueSchema, type InsertIssue, CATEGORIES, URGENCY_LEVELS } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Zap, Loader2, Camera, Upload, X, ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRef, useState } from "react";
import { useUser } from "@/hooks/use-user";

const URGENCY_DESCRIPTIONS: Record<string, string> = {
  low: "Can wait a few days",
  medium: "Needs attention today",
  high: "Needs help within hours",
  critical: "Emergency — immediate help needed",
};

const URGENCY_COLORS: Record<string, string> = {
  low: "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
  medium: "border-yellow-500 bg-yellow-50 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400",
  high: "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400",
  critical: "border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
};

function PhotoPicker({ value, onChange }: { value?: string | null; onChange: (v: string | null) => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => onChange(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  if (value) {
    return (
      <div className="relative rounded-xl overflow-hidden border border-border">
        <img src={value} alt="Issue photo" className="w-full h-48 object-cover" data-testid="img-preview" />
        <button
          type="button"
          onClick={() => onChange(null)}
          data-testid="button-remove-photo"
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/50 to-transparent px-3 py-2">
          <p className="text-white text-xs font-medium">Photo attached</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="button-take-photo"
          onClick={() => cameraInputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-2 h-24 rounded-xl border-2 border-dashed border-border bg-muted/40 hover:bg-muted/70 hover:border-primary/40 transition-colors text-muted-foreground"
        >
          <Camera className="w-5 h-5" />
          <span className="text-xs font-medium">Take Photo</span>
        </button>
        <button
          type="button"
          data-testid="button-upload-photo"
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-2 h-24 rounded-xl border-2 border-dashed border-border bg-muted/40 hover:bg-muted/70 hover:border-primary/40 transition-colors text-muted-foreground"
        >
          <Upload className="w-5 h-5" />
          <span className="text-xs font-medium">Upload Photo</span>
        </button>
      </div>
      <p className="text-xs text-muted-foreground flex items-center gap-1">
        <ImageIcon className="w-3 h-3" />
        Adding a photo helps people understand the issue faster
      </p>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFileChange} />
    </div>
  );
}

export default function PostIssue() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [photoData, setPhotoData] = useState<string | null>(null);
  const { user } = useUser();

  const form = useForm<InsertIssue>({
    resolver: zodResolver(insertIssueSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "other",
      location: "",
      urgency: "medium",
      authorName: user?.displayName ?? "",
      imageData: null,
    },
  });

  const mutation = useMutation({
    mutationFn: (data: InsertIssue) => apiRequest("POST", "/api/issues", data),
    onSuccess: async (res) => {
      const issue = await res.json();
      queryClient.invalidateQueries({ queryKey: ["/api/issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/issues/mine"] });
      toast({ title: "Issue posted!", description: "People nearby will see your request." });
      navigate(`/issues/${issue.id}`);
    },
    onError: () => {
      toast({ title: "Failed to post issue", variant: "destructive" });
    },
  });

  function onSubmit(data: InsertIssue) {
    mutation.mutate({ ...data, imageData: photoData });
  }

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
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5">
        <div className="mb-5">
          <h1 className="text-lg font-bold">Post an Issue</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Describe your problem and get help from people nearby.</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Photo <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <PhotoPicker value={photoData} onChange={setPhotoData} />
            </div>

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input data-testid="input-title" placeholder="e.g. Water pipe burst in my basement" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      data-testid="input-description"
                      placeholder="Describe what's happening and what kind of help you need..."
                      className="resize-none min-h-[90px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="urgency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Urgency</FormLabel>
                  <div className="grid grid-cols-2 gap-2">
                    {URGENCY_LEVELS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        data-testid={`button-urgency-${u}`}
                        onClick={() => field.onChange(u)}
                        className={`text-left px-3 py-2.5 rounded-lg border-2 transition-all ${
                          field.value === u
                            ? URGENCY_COLORS[u]
                            : "border-border bg-muted/30 text-muted-foreground hover:bg-muted/60"
                        }`}
                      >
                        <p className="text-xs font-semibold capitalize">{u}</p>
                        <p className="text-xs opacity-75 mt-0.5 leading-tight">{URGENCY_DESCRIPTIONS[u]}</p>
                      </button>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input data-testid="input-location" placeholder="e.g. 123 Main St, Brooklyn or Downtown area" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="authorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name</FormLabel>
                  <FormControl>
                    <Input
                      data-testid="input-author-name"
                      placeholder="e.g. Alex"
                      {...field}
                      readOnly={!!user}
                      className={user ? "bg-muted/50 text-muted-foreground" : ""}
                    />
                  </FormControl>
                  {user && (
                    <p className="text-xs text-muted-foreground">Using your account name</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              data-testid="button-submit-issue"
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Posting...</>
              ) : (
                "Post Issue"
              )}
            </Button>
          </form>
        </Form>
      </main>
    </div>
  );
}

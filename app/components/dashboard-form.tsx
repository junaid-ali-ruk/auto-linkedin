"use client";

import { useState } from "react";
import { signIn, signOut, useSession } from "@/lib/auth-client";
import { client } from "@/lib/eden";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, Linkedin, Send, Sparkles, LogOut, Calendar, AlertCircle, CheckCircle } from "lucide-react";

export function DashboardForm() {
  const { data: session, isPending } = useSession();
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState<"professional" | "casual" | "storytelling">("professional");
  const [variants, setVariants] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [scheduling, setScheduling] = useState<number | null>(null);
  const [postingNow, setPostingNow] = useState<number | null>(null);
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleConnect = async () => {
    clearMessages();
    await signIn.social({
      provider: "linkedin",
      callbackURL: window.location.origin,
    });
  };

  const handleGenerate = async () => {
    clearMessages();
    setGenerating(true);
    try {
      const { data, error } = await client.api.posts.generate.post({
        topic,
        tone,
      });
      if (error) {
        console.error("Generation error:", error);
        const errorMessage = typeof error.value === 'object' && error.value !== null && 'error' in error.value 
          ? (error.value as any).error 
          : "Failed to generate posts";
        throw new Error(errorMessage);
      }
      setVariants(data?.variants || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSchedule = async (content: string, index: number) => {
    clearMessages();
    setScheduling(index);
    try {
      const scheduledFor = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const { data, error } = await client.api.posts.schedule.post({
        content,
        scheduledFor,
      });
      if (error) {
        console.error("Scheduling error:", error);
        const errorMessage = typeof error.value === 'object' && error.value !== null && 'error' in error.value 
          ? (error.value as any).error 
          : "Failed to schedule post";
        throw new Error(errorMessage);
      }
      setSuccess("Post scheduled successfully! It will be published in 1 hour.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setScheduling(null);
    }
  };

  const handlePostNow = async (content: string, index: number) => {
    clearMessages();
    setPostingNow(index);
    try {
      const { data, error } = await client.api.posts["post-now"].post({
        content,
      });
      if (error) {
        console.error("Post Now error:", error);
        const errorMessage = typeof error.value === 'object' && error.value !== null && 'error' in error.value 
          ? (error.value as any).error 
          : "Failed to publish post";
        throw new Error(errorMessage);
      }
      setSuccess("Published to LinkedIn successfully!");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setPostingNow(null);
    }
  };

  if (isPending) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin w-8 h-8 text-blue-500" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <section className="py-24 text-center space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
        <div className="space-y-4">
          <h2 className="text-5xl md:text-7xl font-extrabold tracking-tighter bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">
            LinkedIn Posting,<br />Enhanced by AI.
          </h2>
          <p className="text-xl text-zinc-400 max-w-2xl mx-auto">
            Generate high-impact content, schedule posts, and grow your professional presence automatically.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
          <Button onClick={handleConnect} className="bg-blue-600 hover:bg-blue-700 text-white gap-2 px-10 h-14 rounded-full text-lg font-semibold shadow-lg shadow-blue-900/20 transition-all hover:scale-105 active:scale-95">
            <Linkedin className="w-5 h-5" />
            Connect with LinkedIn
          </Button>
          <Button variant="outline" className="border-zinc-800 bg-zinc-950 text-white px-10 h-14 rounded-full text-lg font-semibold hover:bg-zinc-900 transition-all">
            Watch Demo
          </Button>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-zinc-400">
            Welcome back, {session?.user?.name || session?.user?.email || "there"}
          </p>
        </div>
        <Button 
            variant="outline" 
            size="sm" 
            onClick={() => signOut()} 
            className="border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 text-zinc-400 gap-2"
        >
            <LogOut className="w-4 h-4" />
            Sign Out
        </Button>
      </div>

      {/* Notifications */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-md w-full pointer-events-none">
        {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-right-2 pointer-events-auto shadow-xl backdrop-blur-md">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{error}</p>
            </div>
        )}
        {success && (
            <div className="bg-green-500/10 border border-green-500/50 text-green-500 p-4 rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-right-2 pointer-events-auto shadow-xl backdrop-blur-md">
                <CheckCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{success}</p>
            </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Generator Section */}
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold">Create something amazing</h2>
            <p className="text-zinc-400">Tell us what's on your mind, and we'll draft it for you.</p>
          </div>

          <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-sm">
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-300">Topic</label>
                <Textarea
                  placeholder="What is your post about?"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={500}
                  className="bg-zinc-950 border-zinc-800 min-h-[120px] focus:ring-blue-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-300">Tone</label>
                <Select value={tone} onValueChange={(val: any) => setTone(val)}>
                  <SelectTrigger className="bg-zinc-950 border-zinc-800">
                    <SelectValue placeholder="Select tone" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="storytelling">Storytelling</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
                            <CardFooter className="px-6 pb-6 pt-0">
                              <Button
                                onClick={handleGenerate}
                                disabled={!topic || generating}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2 h-11"
                              >
                                {generating ? (
                                  <div className="animate-spin">
                                    <Loader2 className="w-4 h-4" />
                                  </div>
                                ) : (
                                  <Sparkles className="w-4 h-4" />
                                )}
                                Generate Variants
                              </Button>
                            </CardFooter>
                          </Card>
                        </section>
            
                        {/* Variants Section */}
                        <section className="space-y-6">
                          <div className="flex justify-between items-end">
                            <div className="space-y-1">
                              <h2 className="text-3xl font-bold">Variants</h2>
                              <p className="text-zinc-400">Choose the best fit for your audience.</p>
                            </div>
                          </div>
            
                          {variants.length > 0 ? (
                            <div className="space-y-4">
                              {variants.map((v, i) => (
                                <Card key={i} className="bg-zinc-900/30 border-zinc-800 hover:border-zinc-700 transition-colors">
                                  <CardContent className="p-6">
                                    <p className="text-zinc-200 text-sm leading-relaxed whitespace-pre-wrap">{v}</p>
                                  </CardContent>
                                  <CardFooter className="p-4 border-t border-zinc-800 flex justify-end gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleSchedule(v, i)}
                                      disabled={scheduling === i}
                                      className="border-zinc-700 hover:bg-zinc-800 gap-2 h-9"
                                    >
                                      {scheduling === i ? (
                                        <div className="animate-spin">
                                          <Loader2 className="w-4 h-4" />
                                        </div>
                                      ) : (
                                        <Calendar className="w-4 h-4" />
                                      )}
                                      Schedule
                                    </Button>
                                    <Button
                                      size="sm"
                                      onClick={() => handlePostNow(v, i)}
                                      disabled={postingNow === i}
                                      className="bg-white text-black hover:bg-zinc-200 gap-2 h-9"
                                    >
                                      {postingNow === i ? (
                                        <div className="animate-spin">
                                          <Loader2 className="w-4 h-4" />
                                        </div>
                                      ) : (
                                        <Send className="w-4 h-4" />
                                      )}
                                      Post Now
                                    </Button>
                                  </CardFooter>
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <div className="h-[400px] border-2 border-dashed border-zinc-800 rounded-xl flex flex-col items-center justify-center text-zinc-500 gap-3">
                              <Sparkles className="w-10 h-10 opacity-20" />
                              <p>Your AI-generated posts will appear here.</p>
                            </div>
                          )}
                        </section>      </div>
    </>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Save, RotateCcw } from "lucide-react";

interface Prompts {
  prompt_content_generator: string;
  prompt_quality_reviewer: string;
  prompt_brand_analyzer: string;
}

export default function AdminPromptsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [prompts, setPrompts] = useState<Prompts>({
    prompt_content_generator: "",
    prompt_quality_reviewer: "",
    prompt_brand_analyzer: "",
  });

  useEffect(() => {
    fetchPrompts();
  }, []);

  const fetchPrompts = async () => {
    try {
      const response = await fetch("/api/admin/prompts");
      if (response.ok) {
        const data = await response.json();
        setPrompts(data);
      }
    } catch (error) {
      console.error("Failed to fetch prompts:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePrompt = async (key: string, value: string) => {
    setIsSaving(true);
    try {
      await fetch("/api/admin/prompts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      toast.success("Prompt saved");
    } catch {
      toast.error("Failed to save prompt");
    } finally {
      setIsSaving(false);
    }
  };

  const resetPrompt = async (key: string) => {
    try {
      const response = await fetch(`/api/admin/prompts/reset?key=${key}`, {
        method: "POST",
      });
      if (response.ok) {
        const data = await response.json();
        setPrompts({ ...prompts, [key]: data.value });
        toast.success("Prompt reset to default");
      }
    } catch {
      toast.error("Failed to reset prompt");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">System Prompts</h1>
        <p className="text-muted-foreground">Configure AI prompts for content generation</p>
      </div>

      <Tabs defaultValue="generator" className="space-y-4">
        <TabsList>
          <TabsTrigger value="generator">Content Generator</TabsTrigger>
          <TabsTrigger value="reviewer">Quality Reviewer</TabsTrigger>
          <TabsTrigger value="analyzer">Brand Analyzer</TabsTrigger>
        </TabsList>

        <TabsContent value="generator">
          <Card>
            <CardHeader>
              <CardTitle>Content Generator Prompt</CardTitle>
              <CardDescription>
                This prompt is used to generate social media posts from images
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={prompts.prompt_content_generator}
                onChange={(e) =>
                  setPrompts({ ...prompts, prompt_content_generator: e.target.value })
                }
                rows={20}
                className="font-mono text-sm"
              />
              <div className="flex gap-2">
                <Button
                  onClick={() =>
                    savePrompt("prompt_content_generator", prompts.prompt_content_generator)
                  }
                  disabled={isSaving}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => resetPrompt("prompt_content_generator")}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset to Default
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviewer">
          <Card>
            <CardHeader>
              <CardTitle>Quality Reviewer Prompt</CardTitle>
              <CardDescription>
                This prompt reviews and improves generated content
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={prompts.prompt_quality_reviewer}
                onChange={(e) =>
                  setPrompts({ ...prompts, prompt_quality_reviewer: e.target.value })
                }
                rows={20}
                className="font-mono text-sm"
              />
              <div className="flex gap-2">
                <Button
                  onClick={() =>
                    savePrompt("prompt_quality_reviewer", prompts.prompt_quality_reviewer)
                  }
                  disabled={isSaving}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => resetPrompt("prompt_quality_reviewer")}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset to Default
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analyzer">
          <Card>
            <CardHeader>
              <CardTitle>Brand Analyzer Prompt</CardTitle>
              <CardDescription>
                This prompt analyzes existing posts to learn brand voice
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={prompts.prompt_brand_analyzer}
                onChange={(e) =>
                  setPrompts({ ...prompts, prompt_brand_analyzer: e.target.value })
                }
                rows={20}
                className="font-mono text-sm"
              />
              <div className="flex gap-2">
                <Button
                  onClick={() =>
                    savePrompt("prompt_brand_analyzer", prompts.prompt_brand_analyzer)
                  }
                  disabled={isSaving}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => resetPrompt("prompt_brand_analyzer")}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset to Default
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

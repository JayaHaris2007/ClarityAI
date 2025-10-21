"use client";

import { useState, useRef, useTransition, useEffect, useActionState } from 'react';
import { useUser } from '@/firebase';
import { HistorySidebar } from '@/components/history-sidebar';
import { askQuestionAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bot, User as UserIcon, Send, BookCheck, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Message = {
  role: 'user' | 'ai';
  content: string;
  resources?: string[];
};

export default function Home() {
  const { user, isUserLoading: authLoading } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatCount, setChatCount] = useState(0); // To trigger history refresh
  const [isPending, startTransition] = useTransition();
  const [formState, formAction] = useActionState(askQuestionAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formState?.error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description:
          typeof formState.error === 'string'
            ? formState.error
            : 'An unexpected error occurred.',
      });
      setMessages((prev) => prev.slice(0, prev.length -1));
    }

    if (formState?.data) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          content: formState.data.explanation,
          resources: formState.data.resources,
        },
      ]);
      formRef.current?.reset();
      setChatCount((c) => c + 1);
    }
  }, [formState, toast]);

  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [messages, isPending]);

  const handleFormSubmit = (formData: FormData) => {
    const question = formData.get('question') as string;
    if (!question || question.length < 10) {
      toast({
        variant: 'destructive',
        title: 'Invalid Question',
        description: 'Question must be at least 10 characters long.',
      });
      return;
    }

    setMessages((prev) => [...prev, { role: 'user', content: question }]);

    startTransition(() => {
      formAction(formData);
    });
  };

  if (authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-secondary">
      <div className="hidden md:flex md:w-80 lg:w-96 flex-shrink-0">
        <HistorySidebar userId={user?.uid ?? 'guest'} chatCount={chatCount} />
      </div>
      <main className="flex flex-1 flex-col p-4">
        <div className="flex-1 flex flex-col bg-background rounded-lg border shadow-sm relative overflow-hidden">
          <ScrollArea className="flex-1" ref={scrollAreaRef}>
            <div className="space-y-6 max-w-4xl mx-auto p-6">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex items-start gap-4 ${
                    message.role === 'user' ? 'justify-end' : ''
                  }`}
                >
                  {message.role === 'ai' && (
                    <Avatar>
                      <AvatarFallback>
                        <Bot />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <Card
                    className={`${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary'
                    }`}
                  >
                    <CardContent className="p-4 text-sm whitespace-pre-wrap">
                      <p>{message.content}</p>
                      {message.role === 'ai' &&
                        message.resources &&
                        message.resources.length > 0 && (
                          <div className="mt-4 border-t pt-3">
                            <h4 className="font-semibold flex items-center gap-2 mb-2 text-secondary-foreground">
                              <BookCheck size={16} /> Resources:
                            </h4>
                            <ul className="list-disc list-inside space-y-1 text-sm text-secondary-foreground/80">
                              {message.resources.map((res, i) => (
                                <li key={i}>
                                  <a
                                    href={res}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:underline"
                                  >
                                    {res}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                  {message.role === 'user' && (
                    <Avatar>
                      <AvatarImage src={user?.photoURL ?? undefined} />
                      <AvatarFallback>
                        {user ? user.displayName?.charAt(0) : <UserIcon />}
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              {isPending && (
                <div className="flex items-start gap-4">
                  <Avatar>
                    <AvatarFallback>
                      <Bot />
                    </AvatarFallback>
                  </Avatar>
                  <Card className="w-full bg-secondary">
                    <CardContent className="p-4 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                  </Card>
                </div>
              )}
               {messages.length === 0 && !isPending && (
                 <div className="text-center p-8 text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <Bot size={48} className="mx-auto mb-4 text-primary"/>
                    <h2 className="text-2xl font-semibold font-headline text-foreground">ClarityAI</h2>
                    <p className="mt-2">Ask anything. Get clear, AI-powered answers.</p>
                </div>
              )}
            </div>
          </ScrollArea>
          <div className="p-4 border-t bg-background/80 backdrop-blur-sm">
            <form
              ref={formRef}
              action={handleFormSubmit}
              className="flex items-start gap-4 max-w-4xl mx-auto w-full"
            >
              <input
                type="hidden"
                name="userId"
                value={user?.uid ?? 'guest'}
              />
              <Textarea
                name="question"
                placeholder={
                  isPending
                    ? 'Generating answer...'
                    : 'Type your question here...'
                }
                className="flex-1 resize-none bg-secondary focus-visible:ring-1"
                rows={1}
                disabled={isPending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!isPending && formRef.current) {
                      const formData = new FormData(formRef.current);
                      handleFormSubmit(formData);
                    }
                  }
                }}
              />
              <Button type="submit" size="icon" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="sr-only">Send</span>
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

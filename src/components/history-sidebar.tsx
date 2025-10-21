'use client';

import { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Bot } from 'lucide-react';

import type { Chat } from '@/app/actions';
import { getHistoryAction } from '@/app/actions';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthButton } from './auth-button';

export function HistorySidebar({
  userId,
  chatCount,
}: {
  userId: string;
  chatCount: number;
}) {
  const [history, setHistory] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      setLoading(true);
      if (userId !== 'guest') {
        const newHistory = await getHistoryAction(userId);
        setHistory(newHistory);
      } else {
        setHistory([]);
      }
      setLoading(false);
    }
    loadHistory();
  }, [userId, chatCount]);

  return (
    <div className="h-full flex flex-col bg-card border-r">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="text-lg font-headline font-semibold flex items-center gap-2">
          <Bot size={20} className="text-primary" /> ClarityAI
        </h2>
        <AuthButton />
      </div>
      <div className="p-4 border-b">
        <h3 className="font-semibold text-foreground">History</h3>
      </div>
      <ScrollArea className="flex-1">
        {loading && (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
          </div>
        )}
        {!loading && history.length === 0 && (
          <div className="p-4 text-sm text-center text-muted-foreground mt-8">
            Your question history will appear here once you sign in and ask a
            question.
          </div>
        )}
        {!loading && history.length > 0 && (
          <div className="p-2 space-y-1">
            {history.map((chat) => (
              <div
                key={chat.id}
                className="block p-3 rounded-lg"
              >
                <p className="font-medium truncate text-sm">{chat.question}</p>
                <p className="text-xs text-muted-foreground">
                  {chat.createdAt
                    ? formatDistanceToNow(new Date(chat.createdAt), {
                        addSuffix: true,
                      })
                    : 'just now'}
                </p>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

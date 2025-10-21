'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import { filterIrrelevantContent } from '@/ai/flows/filter-irrelevant-prompts';
import { resolveUserDoubts } from '@/ai/flows/resolve-user-doubts';

const questionSchema = z.object({
  question: z.string().min(10, 'Question must be at least 10 characters long.'),
  userId: z.string(),
});

export type Chat = {
  id: string;
  question: string;
  explanation: string;
  resources: string[];
  createdAt: Date;
  userId: string;
};

type ActionState = {
  error?: string | { [key: string]: string[] };
  data?: {
    question: string;
    explanation: string;
    resources: string[];
  };
} | null;

export async function askQuestionAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validatedFields = questionSchema.safeParse({
    question: formData.get('question'),
    userId: formData.get('userId'),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { question, userId } = validatedFields.data;
  const { firestore } = initializeFirebase();

  try {
    const filterResult = await filterIrrelevantContent({ prompt: question });

    if (!filterResult.isRelevant) {
      return {
        error:
          'Your question was deemed irrelevant or inappropriate. Please ask a different question.',
      };
    }

    const aiResponse = await resolveUserDoubts({
      question: filterResult.filteredPrompt,
    });

    if (userId !== 'guest') {
      await addDoc(collection(firestore, 'chats'), {
        userId,
        question: filterResult.filteredPrompt,
        explanation: aiResponse.explanation,
        resources: aiResponse.resources,
        createdAt: serverTimestamp(),
      });
    }

    revalidatePath('/');

    return {
      data: {
        question: filterResult.filteredPrompt,
        ...aiResponse,
      },
    };
  } catch (e) {
    console.error(e);
    return {
      error:
        'An error occurred while processing your request. Please try again later.',
    };
  }
}

export async function getHistoryAction(userId: string): Promise<Chat[]> {
  if (userId === 'guest') {
    return [];
  }

  const { firestore } = initializeFirebase();

  try {
    const q = query(
      collection(firestore, 'chats'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const querySnapshot = await getDocs(q);

    const history: Chat[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Firestore serverTimestamp is null on client until written, then becomes a Timestamp object.
      // We need to handle this when rendering.
      const createdAt = data.createdAt?.toDate() || new Date();
      history.push({
        id: doc.id,
        question: data.question,
        explanation: data.explanation,
        resources: data.resources,
        createdAt: createdAt,
        userId: data.userId,
      });
    });
    return history;
  } catch (error) {
    console.error('Error fetching history:', error);
    return [];
  }
}

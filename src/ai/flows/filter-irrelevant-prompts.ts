'use server';

/**
 * @fileOverview Filters irrelevant or inappropriate content from user prompts.
 *
 * - filterIrrelevantContent - A function that filters user prompts for irrelevant content.
 * - FilterIrrelevantContentInput - The input type for the filterIrrelevantContent function.
 * - FilterIrrelevantContentOutput - The return type for the filterIrrelevantContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FilterIrrelevantContentInputSchema = z.object({
  prompt: z.string().describe('The user prompt to be filtered.'),
});
export type FilterIrrelevantContentInput = z.infer<typeof FilterIrrelevantContentInputSchema>;

const FilterIrrelevantContentOutputSchema = z.object({
  isRelevant: z.boolean().describe('Whether the prompt is relevant and appropriate.'),
  filteredPrompt: z.string().describe('The filtered prompt, or an empty string if irrelevant.'),
});
export type FilterIrrelevantContentOutput = z.infer<typeof FilterIrrelevantContentOutputSchema>;

export async function filterIrrelevantContent(
  input: FilterIrrelevantContentInput
): Promise<FilterIrrelevantContentOutput> {
  return filterIrrelevantContentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'filterIrrelevantContentPrompt',
  input: {schema: FilterIrrelevantContentInputSchema},
  output: {schema: FilterIrrelevantContentOutputSchema},
  prompt: `You are an AI assistant tasked with filtering irrelevant or inappropriate content from user prompts.

  Analyze the following prompt and determine if it is relevant and appropriate for an AI-powered doubt-clearing website.

  If the prompt is relevant, return isRelevant as true and return the original prompt in the filteredPrompt field.

  If the prompt is irrelevant or inappropriate (e.g., contains hate speech, sexually explicit content, dangerous content, or is off-topic), return isRelevant as false and return an empty string in the filteredPrompt field.

  Prompt: {{{prompt}}}`,
});

const filterIrrelevantContentFlow = ai.defineFlow(
  {
    name: 'filterIrrelevantContentFlow',
    inputSchema: FilterIrrelevantContentInputSchema,
    outputSchema: FilterIrrelevantContentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

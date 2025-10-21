import { config } from 'dotenv';
config();

import '@/ai/flows/filter-irrelevant-prompts.ts';
import '@/ai/flows/resolve-user-doubts.ts';
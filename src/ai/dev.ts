import { config } from 'dotenv';
config();

import '@/ai/flows/auto-categorize-grievance.ts';
import '@/ai/flows/suggest-similar-grievance.ts';
import '@/ai/flows/triage-grievance.ts';

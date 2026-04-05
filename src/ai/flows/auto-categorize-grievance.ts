'use server';
/**
 * @fileOverview An AI agent for automatically categorizing grievances based on their description.
 *
 * - autoCategorizeGrievance - A function that handles the grievance categorization process.
 * - AutoCategorizeGrievanceInput - The input type for the autoCategorizeGrievance function.
 * - AutoCategorizeGrievanceOutput - The return type for the autoCategorizeGrievance function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutoCategorizeGrievanceInputSchema = z.object({
  description: z
    .string()
    .describe('The detailed description of the citizen\'s grievance.'),
});
export type AutoCategorizeGrievanceInput = z.infer<
  typeof AutoCategorizeGrievanceInputSchema
>;

const AutoCategorizeGrievanceOutputSchema = z.object({
  suggestedCategory: z
    .enum([
      'Water',
      'Electricity',
      'Roads',
      'Sanitation',
      'Health Department',
      'Education Department',
      'Transport Department',
      'Revenue Department',
      'Public Works Department',
      'Other',
    ])
    .describe(
      'The most relevant category for the grievance based on the description.'
    ),
});
export type AutoCategorizeGrievanceOutput = z.infer<
  typeof AutoCategorizeGrievanceOutputSchema
>;

export async function autoCategorizeGrievance(
  input: AutoCategorizeGrievanceInput
): Promise<AutoCategorizeGrievanceOutput> {
  return autoCategorizeGrievanceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeGrievancePrompt',
  input: {schema: AutoCategorizeGrievanceInputSchema},
  output: {schema: AutoCategorizeGrievanceOutputSchema},
  prompt: `You are an AI assistant tasked with categorizing public grievances.

Based on the following grievance description, suggest the single most relevant category from the provided list. If none of the specific categories fit well, choose 'Other'.

Available Categories:
- Water
- Electricity
- Roads
- Sanitation
- Health Department
- Education Department
- Transport Department
- Revenue Department
- Public Works Department
- Other

Grievance Description: {{{description}}}`,
});

const autoCategorizeGrievanceFlow = ai.defineFlow(
  {
    name: 'autoCategorizeGrievanceFlow',
    inputSchema: AutoCategorizeGrievanceInputSchema,
    outputSchema: AutoCategorizeGrievanceOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);

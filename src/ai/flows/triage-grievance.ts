'use server';
/**
 * @fileOverview An AI agent for triaging and structuring raw civic grievance descriptions.
 *
 * - triageGrievance - A function that handles the grievance triage process.
 * - TriageGrievanceInput - The input type for the triageGrievance function.
 * - TriageGrievanceOutput - The return type for the triageGrievance function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {formatISO, addBusinessDays} from 'date-fns';

const TriageGrievanceInputSchema = z.object({
  description: z
    .string()
    .describe('The raw text description of the civic issue.'),
});
export type TriageGrievanceInput = z.infer<typeof TriageGrievanceInputSchema>;

const TriageGrievanceOutputSchema = z.object({
  priority: z
    .enum(['Low', 'Medium', 'High'])
    .describe(
      'The priority level based on public impact and safety.'
    ),
  severity: z
    .enum(['Low', 'Medium', 'High', 'Critical'])
    .describe('The severity level based on immediate danger to life or property.'),
  tags: z
    .array(z.string())
    .min(3)
    .max(5)
    .describe('3 to 5 relevant searchable tags, as single words or camelCase (e.g., #pothole, #roadSafety).'),
  suggestedDeadline: z
    .string()
    .describe(
      'A realistic resolution deadline in YYYY-MM-DD ISO format based on the priority.'
    ),
});
export type TriageGrievanceOutput = z.infer<typeof TriageGrievanceOutputSchema>;


export async function triageGrievance(
  input: TriageGrievanceInput
): Promise<TriageGrievanceOutput> {
  return triageGrievanceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'triageGrievancePrompt',
  input: {schema: z.object({
    description: TriageGrievanceInputSchema.shape.description,
    currentDate: z.string()
  })},
  output: {schema: TriageGrievanceOutputSchema},
  prompt: `You are the AI Triage Engine for "CivicConnect," a government-citizen portal. Your goal is to analyze raw complaint descriptions and extract structured metadata to help government officials prioritize issues.

Current Date: {{{currentDate}}}

Complaint Description:
"{{{description}}}"

Based on the description and current date, perform the following tasks:

1.  **Prioritize**: Rate the Priority as [Low, Medium, High] based on public impact and general safety.
2.  **Assess Severity**: Rate Severity as [Low, Medium, High, Critical] based on immediate danger to life, health, or property. A 'Critical' severity implies immediate, urgent risk.
3.  **Tagging**: Generate 3 to 5 relevant searchable tags. Tags should be single words or camelCase (e.g., #pothole, #roadSafety, #waterLeakage).
4.  **Set Deadline**: Based *only* on the Priority you assigned, suggest a deadline by adding business days to the current date.
    - High Priority: Add 3 business days.
    - Medium Priority: Add 7 business days.
    - Low Priority: Add 14 business days.
    Return the deadline in YYYY-MM-DD ISO format.

Return the result in the specified structured format.
`,
});

const triageGrievanceFlow = ai.defineFlow(
  {
    name: 'triageGrievanceFlow',
    inputSchema: TriageGrievanceInputSchema,
    outputSchema: TriageGrievanceOutputSchema,
  },
  async (input) => {
    const {output} = await prompt({
        description: input.description,
        currentDate: formatISO(new Date(), { representation: 'date' }),
    });

    if (!output) {
      throw new Error('AI triage failed to produce an output.');
    }
    
    // Ensure the output has a valid deadline, calculating it as a fallback.
    if (!output.suggestedDeadline) {
      let daysToAdd = 14;
      if (output.priority === 'High') daysToAdd = 3;
      if (output.priority === 'Medium') daysToAdd = 7;
      output.suggestedDeadline = formatISO(addBusinessDays(new Date(), daysToAdd), { representation: 'date' });
    }
    
    return output;
  }
);

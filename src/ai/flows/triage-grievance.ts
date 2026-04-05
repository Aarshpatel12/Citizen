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
import {formatISO} from 'date-fns';

const TriageGrievanceInputSchema = z.object({
  description: z
    .string()
    .describe('The raw text description of the civic issue.'),
});
export type TriageGrievanceInput = z.infer<typeof TriageGrievanceInputSchema>;

const TriageGrievanceOutputSchema = z.object({
  category: z
    .enum([
      'Infrastructure',
      'Water Department',
      'Electricity',
      'Health',
      'Environment',
      'Sanitation',
      'Public Safety',
      'Other',
    ])
    .describe('The most relevant department for the complaint.'),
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
      'A realistic resolution deadline in YYYY-MM-DD ISO format based on the priority (e.g., High = 3 days, Low = 14 days).'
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
  prompt: `You are the AI Triage Engine for "CivicConnect," a government-citizen portal. Your goal is to analyze raw complaint descriptions and extract structured metadata to help government officials prioritize and route issues efficiently.

Current Date: {{{currentDate}}}

Complaint Description:
"{{{description}}}"

Based on the description and current date, perform the following tasks:

1.  **Categorize**: Assign the complaint to ONE of the following departments: [Infrastructure, Water Department, Electricity, Health, Environment, Sanitation, Public Safety, Other].
2.  **Prioritize**: Rate the Priority as [Low, Medium, High] based on public impact and general safety.
3.  **Assess Severity**: Rate Severity as [Low, Medium, High, Critical] based on the immediate danger to life, health, or property. A 'Critical' severity implies immediate, urgent risk.
4.  **Tagging**: Generate 3 to 5 relevant searchable tags. Tags should be single words or camelCase (e.g., #pothole, #roadSafety, #waterLeakage).
5.  **Set Deadline**: Suggest a realistic resolution deadline in YYYY-MM-DD ISO format. Base the deadline on the priority you assigned. A high priority issue should be resolved faster than a low priority one.
    - High Priority: Suggest a deadline within 3 business days from the current date.
    - Medium Priority: Suggest a deadline within 7 business days from the current date.
    - Low Priority: Suggest a deadline within 14 business days from the current date.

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
    const currentDate = formatISO(new Date(), { representation: 'date' });
    const {output} = await prompt({
        description: input.description,
        currentDate: currentDate,
    });
    return output!;
  }
);

'use server';
/**
 * @fileOverview This file defines a Genkit flow for suggesting similar grievances to a newly submitted one.
 * It analyzes the new grievance's description and location against existing pending complaints
 * to help citizens upvote existing issues instead of creating duplicates.
 *
 * - suggestSimilarGrievance - A function that suggests similar grievances.
 * - SuggestSimilarGrievanceInput - The input type for the suggestSimilarGrievance function.
 * - SuggestSimilarGrievanceOutput - The return type for the suggestSimilarGrievance function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestSimilarGrievanceInputSchema = z.object({
  newComplaintDescription: z.string().describe('The description of the new complaint being lodged.'),
  newComplaintLocation: z.string().describe('The district or city of the new complaint.'),
  newComplaintCategory: z.string().describe('The category of the new complaint (e.g., Water, Electricity, Roads).')
});
export type SuggestSimilarGrievanceInput = z.infer<typeof SuggestSimilarGrievanceInputSchema>;

const SuggestedComplaintSchema = z.object({
  id: z.string().describe('The unique identifier of the existing similar complaint.'),
  description: z.string().describe('The description of the existing similar complaint.'),
  location: z.string().describe('The district or city of the existing similar complaint.'),
  category: z.string().describe('The category of the existing similar complaint.'),
  reasonForSimilarity: z.string().describe('A brief explanation of why this existing complaint is similar.')
});

const SuggestSimilarGrievanceOutputSchema = z.array(SuggestedComplaintSchema).describe('A list of suggested similar grievances, if any.');
export type SuggestSimilarGrievanceOutput = z.infer<typeof SuggestSimilarGrievanceOutputSchema>;

interface ExistingComplaint {
  id: string;
  description: string;
  location: string;
  category: string;
  status: string;
}

async function fetchExistingPendingComplaints(
  location: string,
  category: string
): Promise<ExistingComplaint[]> {
  await new Promise(resolve => setTimeout(resolve, 100));

  const allComplaints: ExistingComplaint[] = [
    {
      id: 'CC-2023-A123',
      description: 'Water pipeline burst near Sector 14 market, causing severe water logging and traffic disruption.',
      location: 'Delhi',
      category: 'Water',
      status: 'Pending'
    },
    {
      id: 'CC-2023-B456',
      description: 'Potholes on the main road leading to the train station are dangerous for commuters, especially two-wheelers.',
      location: 'Mumbai',
      category: 'Roads',
      status: 'Pending'
    },
    {
      id: 'CC-2023-C789',
      description: 'Frequent power outages in my apartment complex for the past week, affecting daily life and work.',
      location: 'Bengaluru',
      category: 'Electricity',
      status: 'Pending'
    },
    {
      id: 'CC-2023-D012',
      description: 'Overflowing garbage bins in the residential park, leading to unhygienic conditions and foul smell.',
      location: 'Delhi',
      category: 'Sanitation',
      status: 'Pending'
    },
    {
      id: 'CC-2023-E345',
      description: 'Broken street lights on Mahatma Gandhi Road near the bus stand, making it unsafe after dark.',
      location: 'Delhi',
      category: 'Electricity',
      status: 'Pending'
    },
    {
      id: 'CC-2023-F678',
      description: 'Serious water leakage from the overhead tank in our building, wasting a lot of water.',
      location: 'Delhi',
      category: 'Water',
      status: 'In-Progress'
    },
    {
      id: 'CC-2023-G901',
      description: 'Road damage near the municipal school entrance, causing difficulties for school buses and parents.',
      location: 'Delhi',
      category: 'Roads',
      status: 'Pending'
    },
    {
      id: 'CC-2023-H234',
      description: 'Street dog menace in my locality, they are aggressive and a threat to children.',
      location: 'Delhi',
      category: 'Other',
      status: 'Pending'
    }
  ];

  return allComplaints.filter(
    (complaint) =>
      complaint.status === 'Pending' &&
      complaint.location.toLowerCase() === location.toLowerCase()
  );
}

const suggestSimilarGrievancePrompt = ai.definePrompt({
  name: 'suggestSimilarGrievancePrompt',
  input: {schema: z.object({
    newComplaintDescription: z.string(),
    newComplaintLocation: z.string(),
    newComplaintCategory: z.string(),
    existingPendingComplaints: z.array(z.object({
      id: z.string(),
      description: z.string(),
      location: z.string(),
      category: z.string(),
      status: z.string()
    })).describe('A list of existing pending complaints in the same general location.')
  })},
  output: {schema: SuggestSimilarGrievanceOutputSchema},
  prompt: `You are an AI assistant specialized in identifying similar civic grievances.
Your task is to compare a new complaint with a list of existing pending complaints and suggest any that are highly similar in nature, location, and category.
Focus on identifying complaints that a citizen could reasonably "upvote" instead of creating a new, duplicate entry.

New Complaint Details:
Description: {{{newComplaintDescription}}}
Location: {{{newComplaintLocation}}}
Category: {{{newComplaintCategory}}}

Existing Pending Complaints (in the same or nearby location):
{{#if existingPendingComplaints}}
{{#each existingPendingComplaints}}
Complaint ID: {{this.id}}
Description: {{this.description}}
Location: {{this.location}}
Category: {{this.category}}
---
{{/each}}
{{else}}
No existing pending complaints found for comparison.
{{/if}}

Based on the above, identify any existing complaints that are very similar to the new complaint.
For each similar complaint, provide its ID, description, location, category, and a brief reason for its similarity.
If no sufficiently similar complaints are found, return an empty array.
Consider both semantic similarity in description and proximity in location/category.
Example Output Format:
[
  {
    "id": "CC-2023-A123",
    "description": "Water pipeline burst near Sector 14 market, causing severe water logging and traffic disruption.",
    "location": "Delhi",
    "category": "Water",
    "reasonForSimilarity": "Both complaints are about water pipeline bursts in the same general area, causing similar issues."
  }
]
`
});

const suggestSimilarGrievanceFlow = ai.defineFlow(
  {
    name: 'suggestSimilarGrievanceFlow',
    inputSchema: SuggestSimilarGrievanceInputSchema,
    outputSchema: SuggestSimilarGrievanceOutputSchema
  },
  async (input) => {
    const existingPendingComplaints = await fetchExistingPendingComplaints(
      input.newComplaintLocation,
      input.newComplaintCategory
    );

    const {output} = await suggestSimilarGrievancePrompt({
      newComplaintDescription: input.newComplaintDescription,
      newComplaintLocation: input.newComplaintLocation,
      newComplaintCategory: input.newComplaintCategory,
      existingPendingComplaints: existingPendingComplaints
    });

    return output!;
  }
);

export async function suggestSimilarGrievance(input: SuggestSimilarGrievanceInput): Promise<SuggestSimilarGrievanceOutput> {
  return suggestSimilarGrievanceFlow(input);
}

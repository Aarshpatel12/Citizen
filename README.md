# CivicConnect Portal - Local Setup Guide

CivicConnect is a unified digital platform for citizen grievance reporting and management, built with Next.js, Firebase, and Genkit AI.

## Architecture

This project is a **Full-Stack Application** using a modern serverless architecture:

- **Frontend**: Built with **Next.js 15 (App Router)** and **React 19**. It uses **Tailwind CSS** for styling and **ShadCN UI** for consistent, accessible components.
- **Backend (Storage & Auth)**: Handled by **Firebase**. 
    - **Firestore** is the real-time NoSQL database.
    - **Authentication** manages user identity and roles.
    - **Cloud Storage** handles file uploads (photos and videos).
- **Backend (Logic & AI)**: Implemented using **Genkit AI** flows. These are defined as **Server Actions** (`'use server'`), ensuring that API keys and sensitive AI logic stay on the server side.
- **Security**: Access control is enforced via **Firestore Security Rules** and **Storage Rules**, acting as a robust server-side permission layer.

## Cost Estimation
For a breakdown of how much it costs to run this portal per user, see [docs/COST_ESTIMATION.md](./docs/COST_ESTIMATION.md).

## Prerequisites

- **Node.js**: v18.x or higher
- **npm** or **yarn**
- **Firebase Account**: Access to the [Firebase Console](https://console.firebase.google.com/)
- **Google AI Studio API Key**: Required for Genkit AI features (Get one at [Google AI Studio](https://aistudio.google.com/))

## Setup Steps

### 1. Clone and Install
If you have exported this code to your machine:
1. Open your terminal in the project root.
2. Run `npm install` to install dependencies.

### 2. Firebase Console Configuration
1. Create a new project in the Firebase Console.
2. **Authentication**: Enable Email/Password provider.
3. **Cloud Firestore**: Create a database in "Test Mode" (or apply the rules from `src/firestore.rules`).
4. **Cloud Storage**: Enable it (or apply the rules from `storage.rules`).
5. **Project Settings**: 
   - Add a "Web App" to your project.
   - Copy the `firebaseConfig` object provided.
   - Replace the content in `src/lib/firebase/config.ts` with your actual config.

### 3. Environment Variables
Create a `.env` file in the root directory (or update the existing one) with the following:

```env
# Get this from https://aistudio.google.com/
GOOGLE_GENAI_API_KEY=your_google_ai_studio_api_key

# Required for reverse geocoding in the submission form
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

### 4. Running the Application

Open two terminal windows:

**Terminal 1: The Web App**
```bash
npm run dev
```
The portal will be available at `http://localhost:9002`.

**Terminal 2: Genkit AI Dev UI**
```bash
npm run genkit:dev
```
This starts the Genkit Developer UI, allowing you to test and debug the AI flows (Triage, Categorization, etc.).

## Project Structure

- `/src/app`: Next.js App Router pages and layouts.
- `/src/ai`: Genkit AI flows and prompt definitions (Server-side logic).
- `/src/components`: Reusable UI components (ShadCN).
- `/src/contexts`: React Context providers for global state management.
- `/src/lib`: Firebase initialization and shared utility functions.

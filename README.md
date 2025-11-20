# TechHireHub Aggregator

TechHireHub is a next-generation job portal that uses AI to aggregate, filter, and normalize job listings from major platforms like LinkedIn, Indeed, Naukri Gulf, GulfTalent, Wuzzuf, and Khaleej Times. 

Unlike traditional scrapers that break easily, JobNexus utilizes the **Google Gemini API** with Grounding (Google Search) to intelligently find and verify job listings in real-time.

## 🚀 Key Features

*   **Multi-Platform Aggregation**: Fetches jobs from top global and regional job boards.
*   **Smart 24h Filtering**: Automatically parses diverse date formats (e.g., "3 hours ago", "Just now") to show only the freshest opportunities.
*   **AI-Powered Search**: 
    *   Uses LLM reasoning to normalize company names and titles.
    *   Intelligent fallback to `site:` search operators if direct API data is messy.
    *   Filters out sitemaps, login pages, and generic search results.
*   **Market Insights**: Generates on-the-fly analysis of salaries, top skills, and quick tips for the current search results using Gemini.
*   **Live Updates**: Simulates a background worker that "polls" for new jobs every minute.
*   **Smart Linking**: Directs users to the specific application page, handling "Confidential" companies gracefully.

## 🛠 Tech Stack

*   **Frontend**: React 19, TypeScript
*   **Styling**: Tailwind CSS
*   **AI & Data**: Google Gemini API (`gemini-2.5-flash`) via `@google/genai` SDK
*   **Icons**: Custom SVG icons
*   **Build/Bundling**: ES Modules (No build step required in this environment)

## 🏃‍♂️ How to Run Locally

To run this project on your local machine, we recommend using **Vite** for a modern, fast React development environment.

### Prerequisites
*   **Node.js** (v18 or higher)
*   **npm** or **yarn**
*   A valid **Google Gemini API Key** (Get it from Google AI Studio)

### Step-by-Step Installation

1.  **Create the Project Structure**
    Initialize a new React TypeScript project:
    ```bash
    npm create vite@latest job-nexus -- --template react-ts
    cd job-nexus
    ```

2.  **Install Dependencies**
    Install the required packages, including the Google GenAI SDK:
    ```bash
    npm install @google/genai
    ```
    *(Note: Tailwind CSS setup instructions can be found in the Vite/Tailwind documentation if you wish to compile styles locally)*

3.  **Add Project Files**
    *   Copy the content of `App.tsx` and `index.tsx` (rename to `main.tsx` for Vite) into your `src/` folder.
    *   Create `components/` and `services/` folders inside `src/` and copy the respective files (`JobCard.tsx`, `geminiService.ts`, etc.).
    *   Copy `types.ts` to `src/`.

4.  **Configure Environment Variables**
    Create a `.env` file in the root of your project to securely store your API key.
    ```env
    VITE_API_KEY=your_actual_gemini_api_key_here
    ```
    *Note: You may need to update the API key access in `geminiService.ts` to use `import.meta.env.VITE_API_KEY` instead of `process.env.API_KEY` depending on your bundler configuration.*

5.  **Run the Development Server**
    Start the local server:
    ```bash
    npm run dev
    ```
    Open your browser to `http://localhost:5173` (or the port shown in your terminal) to view the app.

## 🧠 How It Works

1.  **User Query**: The user searches for a job (e.g., "Software Developer" in "Dubai").
2.  **AI Agent**: The app sends a prompt to the Gemini model equipped with Google Search tools.
3.  **Grounding**: Gemini searches the web for real-time listings matching the criteria, specifically looking for posts from the last 24 hours.
4.  **Normalization**: The model extracts unstructured data (HTML/Text) and converts it into a structured JSON format (Title, Company, Time, Source).
5.  **Link Verification**: The system validates URLs to ensure they point to actual job posts, not search index pages.
6.  **Rendering**: React renders the cards, identifying "Fresh" jobs with visual indicators.

## 🧩 Architecture Highlights

*   **`services/geminiService.ts`**: The core logic. It handles the "Prompt Engineering" required to get JSON data from an LLM and implements the fallback logic for generating search URLs when direct links aren't found.
*   **`components/JobCard.tsx`**: Features robust error handling for missing links and visual cues for freshness.
*   **Background Worker**: The `App.tsx` contains a `useEffect` loop that mimics a backend cron job, rotating through different job sources to fetch updates without user intervention.

## 📄 License

MIT
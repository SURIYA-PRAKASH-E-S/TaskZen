
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

const client = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const generateAISubtasks = async (title, description) => {
  const prompt = `
Generate 3 to 5 subtasks for this task.

Title: ${title}
Description: ${description || "No description provided"}

Return only valid JSON:
{
  "subtasks": [
    { "title": "subtask 1" },
    { "title": "subtask 2" },
    { "title": "subtask 3" }
  ]
}
`;

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const result = JSON.parse(response.text);

      if (!Array.isArray(result.subtasks)) {
        throw new Error("Invalid Gemini response format");
      }

      return result;

    } catch (error) {
      const status = error.status || error.code;

      console.error(`Gemini attempt ${attempt} failed:`, error.message);

      // Retry only temporary server/rate-limit errors
      if (![408, 429, 500, 502, 503, 504, 529].includes(status)) {
        throw error;
      }

      if (attempt === maxAttempts) {
        throw new Error(
          "AI service is temporarily unavailable. Please try again later."
        );
      }

      // Exponential backoff: 2 seconds, then 4 seconds
      await sleep(2000 * Math.pow(2, attempt - 1));
    }
  }
};

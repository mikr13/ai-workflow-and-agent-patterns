import { openai } from "@ai-sdk/openai";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";

// Stub: Production DB fetch
async function fetchUserData(userId: string) {
  // In production: await db.users.findUnique({ where: { id: userId } })
  return { id: userId, name: "John Doe", email: "john@example.com" };
}

// Stub: Production calculation service
async function calculateMetrics(data: number[]) {
  // In production: complex analytics computation
  const sum = data.reduce((a, b) => a + b, 0);
  return { sum, avg: sum / data.length, count: data.length };
}

// Stub: External API call
async function getWeatherData(city: string) {
  // In production: await fetch(`https://api.weather.com/v1/${city}`)
  return { city, temp: 72, condition: "Sunny" };
}

async function augmentedLLM(userQuery: string) {
  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: userQuery,
    tools: {
      // Retrieval tool
      retrieveUser: tool({
        description: "Retrieve user information from the database",
        inputSchema: z.object({
          userId: z.string().describe("The user ID to lookup"),
        }),
        execute: async ({ userId }) => {
          const userData = await fetchUserData(userId);
          return userData;
        },
      }),

      // Query/calculation tool
      analyzeData: tool({
        description: "Perform statistical analysis on numerical data",
        inputSchema: z.object({
          values: z.array(z.number()).describe("Array of numbers to analyze"),
        }),
        execute: async ({ values }) => {
          const metrics = await calculateMetrics(values);
          return metrics;
        },
      }),

      // External API tool
      getWeather: tool({
        description: "Get current weather for a city",
        inputSchema: z.object({
          city: z.string().describe("City name"),
        }),
        execute: async ({ city }) => {
          const weather = await getWeatherData(city);
          return weather;
        },
      }),
    },
    stopWhen: stepCountIs(5), // Allow multiple tool calls
  });

  return result;
}

// Usage examples
async function main() {
  // Example 1: Retrieval
  const result1 = await augmentedLLM(
    "Get information about user with ID 'user123'",
  );
  console.log("Retrieval:", result1.text);

  // Example 2: Calculation
  const result2 = await augmentedLLM(
    "Analyze these sales numbers: 100, 150, 200, 175, 225",
  );
  console.log("Analysis:", result2.text);

  // Example 3: External API
  const result3 = await augmentedLLM(
    "What's the weather like in San Francisco?",
  );
  console.log("Weather:", result3.text);

  // Example 4: Multi-step reasoning
  const result4 = await augmentedLLM(
    "Get user user123 info, then check weather in their city if available",
  );
  console.log("Multi-step:", result4.text);
  console.log("Steps taken:", result4.steps);
}

main();

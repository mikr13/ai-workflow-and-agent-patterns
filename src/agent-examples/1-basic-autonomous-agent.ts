import { openai } from "@ai-sdk/openai";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";

/**
 * Basic Autonomous Agent
 *
 * This example demonstrates the core principles from Anthropic's article:
 * - Agent observes environment (through tool results)
 * - Makes decisions based on context
 * - Takes actions independently
 * - Operates in a loop with stopping conditions
 *
 * Key Principle: "Agents are typically just LLMs using tools based on
 * environmental feedback in a loop."
 */

// Simulated environment state
const userDatabase = {
  user123: { id: "user123", name: "Alice Smith", plan: "premium", usage: 150 },
  user456: { id: "user456", name: "Bob Jones", plan: "basic", usage: 50 },
};

const ticketSystem = {
  tickets: [] as Array<{
    id: string;
    userId: string;
    issue: string;
    status: string;
  }>,
};

// Tool definitions with clear documentation (Anthropic's ACI principle)
async function basicAutonomousAgent(userQuery: string) {
  console.log("Starting autonomous agent...");
  console.log(`User query: ${userQuery}\n`);

  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: userQuery,

    // Stopping condition to maintain control
    stopWhen: stepCountIs(5),

    tools: {
      // Retrieval tool - provides "ground truth" from environment
      getUserInfo: tool({
        description:
          "Retrieve user account information including plan type and usage. " +
          "Use this when you need to check user details, plan status, or usage metrics. " +
          "Example: Use for queries about account status or eligibility checks.",
        inputSchema: z.object({
          userId: z.string().describe("The unique user ID (e.g., 'user123')"),
        }),
        execute: async ({ userId }) => {
          console.log(`🔍 Tool called: getUserInfo(${userId})`);
          const user = userDatabase[userId as keyof typeof userDatabase];
          if (!user) {
            return { error: "User not found" };
          }
          return user;
        },
      }),

      // Action tool - makes changes to environment
      createSupportTicket: tool({
        description:
          "Create a new support ticket in the system. " +
          "Use this when the user reports an issue that needs tracking or escalation. " +
          "Always get user information first before creating a ticket. " +
          "Edge case: Do not create duplicate tickets for the same issue.",
        inputSchema: z.object({
          userId: z
            .string()
            .describe("The user ID who is reporting the issue"),
          issue: z.string().describe("Clear description of the reported issue"),
          priority: z
            .enum(["low", "medium", "high"])
            .describe("Priority level based on issue severity"),
        }),
        execute: async ({ userId, issue, priority }) => {
          console.log(
            `🎫 Tool called: createSupportTicket(${userId}, ${priority})`
          );
          const ticketId = `TICKET-${Date.now()}`;
          const ticket = { id: ticketId, userId, issue, status: "open" };
          ticketSystem.tickets.push(ticket);
          return {
            success: true,
            ticketId,
            message: `Ticket created successfully with ${priority} priority`,
          };
        },
      }),

      // Calculation tool - performs analysis
      checkPlanEligibility: tool({
        description:
          "Check if a user is eligible for a plan upgrade or feature access. " +
          "Use this after retrieving user info to determine what actions are available. " +
          "Returns eligibility status and recommended actions.",
        inputSchema: z.object({
          userId: z.string().describe("The user ID to check eligibility for"),
          requestedFeature: z
            .string()
            .describe("The feature or plan the user is requesting"),
        }),
        execute: async ({ userId, requestedFeature }) => {
          console.log(`✓ Tool called: checkPlanEligibility(${userId})`);
          const user = userDatabase[userId as keyof typeof userDatabase];
          if (!user) {
            return { eligible: false, reason: "User not found" };
          }

          const premiumFeatures = ["advanced-analytics", "priority-support"];
          const isPremiumFeature =
            premiumFeatures.includes(requestedFeature);

          return {
            eligible: user.plan === "premium" || !isPremiumFeature,
            currentPlan: user.plan,
            requestedFeature,
            recommendation:
              user.plan === "basic" && isPremiumFeature
                ? "Upgrade to premium plan required"
                : "Feature available",
          };
        },
      }),
    },
  });

  // Display agent's reasoning and actions (transparency principle)
  console.log("\n=== Agent Execution Steps ===");
  result.steps.forEach((step, index) => {
    if (step.toolCalls && step.toolCalls.length > 0) {
      console.log(`\nStep ${index + 1}: Tool calls`);
      step.toolCalls.forEach((call) => {
        const args = "args" in call ? call.args : call.input;
        console.log(`  - ${call.toolName}(${JSON.stringify(args)})`);
      });
    }
    if (step.toolResults && step.toolResults.length > 0) {
      console.log(`  Results:`);
      step.toolResults.forEach((toolResult) => {
        const result = "result" in toolResult ? toolResult.result : toolResult.output;
        console.log(`    ${JSON.stringify(result)}`);
      });
    }
  });

  console.log("\n=== Final Response ===");
  console.log(result.text);

  return {
    response: result.text,
    steps: result.steps,
    toolCallsCount: result.steps.reduce(
      (acc, step) => acc + (step.toolCalls?.length || 0),
      0
    ),
  };
}

// Example usage demonstrating agent autonomy
async function runExamples() {
  console.log("Example 1: Simple information retrieval\n");
  await basicAutonomousAgent("What is the account status for user123?");

  console.log("\n\n" + "=".repeat(80) + "\n\n");

  console.log("Example 2: Multi-step problem solving\n");
  await basicAutonomousAgent(
    "User user456 is reporting an issue with slow loading times. Please investigate and help."
  );

  console.log("\n\n" + "=".repeat(80) + "\n\n");

  console.log("Example 3: Decision making with multiple tools\n");
  await basicAutonomousAgent(
    "User user123 wants access to advanced-analytics feature. Can they use it?"
  );
}

// Run if executed directly
if (import.meta.main) {
  runExamples().catch(console.error);
}

export { basicAutonomousAgent };

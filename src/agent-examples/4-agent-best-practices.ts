import { openai } from "@ai-sdk/openai";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";

/**
 * Agent Best Practices Demo
 *
 * This file demonstrates the three core principles from Anthropic's article:
 *
 * 1. Maintain Simplicity in Design
 *    - Clear, focused tools
 *    - Straightforward agent loop
 *    - Avoid unnecessary complexity
 *
 * 2. Prioritize Transparency
 *    - Explicitly show planning steps
 *    - Log agent decisions
 *    - Make reasoning visible
 *
 * 3. Craft Agent-Computer Interface (ACI) Carefully
 *    - Great tool documentation
 *    - Clear parameter names
 *    - Examples and edge cases
 *    - Poka-yoke (mistake-proofing) tool design
 */

// ============================================================================
// PRINCIPLE 1: MAINTAIN SIMPLICITY
// ============================================================================

/**
 * Simple, focused agent that does one thing well.
 * Avoids the temptation to add complexity without measured improvement.
 */
async function simpleResearchAgent(topic: string) {
  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: `Research the following topic and provide a summary: ${topic}`,
    stopWhen: stepCountIs(3), // Simple stopping condition

    // Focused set of tools - no tool bloat
    tools: {
      searchWeb: tool({
        description:
          "Search the web for information. Returns relevant snippets.",
        inputSchema: z.object({
          query: z.string().describe("Search query"),
        }),
        execute: async ({ query }) => {
          // Simulated search
          return {
            results: [
              `Result 1 for "${query}": Relevant information...`,
              `Result 2 for "${query}": More data...`,
            ],
          };
        },
      }),
    },
  });

  return result.text;
}

// ============================================================================
// PRINCIPLE 2: PRIORITIZE TRANSPARENCY
// ============================================================================

/**
 * Agent with explicit planning and transparent decision-making.
 * User can see exactly what the agent is thinking and doing.
 */
async function transparentAgent(task: string) {
  console.log("🔍 AGENT STARTING");
  console.log(`Task: ${task}\n`);

  // Planning phase - explicitly visible
  console.log("📋 PLANNING PHASE");
  console.log("Agent is analyzing the task...\n");

  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: `You are a transparent agent. Before taking actions, explain your plan.

Task: ${task}

Instructions:
1. First, describe your plan of action
2. Execute the plan step by step
3. After each tool use, briefly explain why you used it
4. Summarize what was accomplished`,

    stopWhen: stepCountIs(5),

    tools: {
      analyzeRequirements: tool({
        description: "Analyze task requirements and create a plan",
        inputSchema: z.object({
          task: z.string(),
        }),
        execute: async ({ task }) => {
          console.log("🎯 Tool: analyzeRequirements");
          console.log(`   Analyzing: ${task}\n`);
          return {
            requirements: ["Step 1", "Step 2", "Step 3"],
            estimatedSteps: 3,
          };
        },
      }),

      executeStep: tool({
        description: "Execute a single step of the plan",
        inputSchema: z.object({
          stepDescription: z.string(),
          stepNumber: z.number(),
        }),
        execute: async ({ stepDescription, stepNumber }) => {
          console.log(`⚡ Tool: executeStep #${stepNumber}`);
          console.log(`   Executing: ${stepDescription}\n`);
          return { completed: true, result: "Step completed successfully" };
        },
      }),
    },
  });

  // Show complete execution trace
  console.log("\n📊 EXECUTION TRACE");
  result.steps.forEach((step, index) => {
    console.log(`\nStep ${index + 1}:`);
    if (step.toolCalls) {
      step.toolCalls.forEach((call) => {
        console.log(`  → Called: ${call.toolName}`);
        const args = "args" in call ? call.args : call.input;
        console.log(`    Args: ${JSON.stringify(args)}`);
      });
    }
  });

  console.log("\n✅ FINAL RESULT");
  console.log(result.text);

  return result;
}

// ============================================================================
// PRINCIPLE 3: CRAFT AGENT-COMPUTER INTERFACE (ACI) CAREFULLY
// ============================================================================

/**
 * Example of well-designed tools following ACI best practices:
 * - Clear descriptions with examples
 * - Edge cases documented
 * - Good parameter names
 * - Input format requirements
 * - Poka-yoke (mistake-proofing)
 */

// ❌ BAD: Poorly designed tool
const badToolExample = {
  name: "do_thing", // Vague name
  description: "Does stuff with files", // Unclear description
  inputSchema: z.object({
    p: z.string(), // Bad parameter name
    f: z.string(), // What is 'f'?
  }),
};

// ✅ GOOD: Well-designed tool following ACI principles
async function wellDesignedAgent(task: string) {
  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: task,
    stopWhen: stepCountIs(4),

    tools: {
      // GOOD: Clear name and comprehensive documentation
      processDataFile: tool({
        // Great tool description - like a docstring for a junior developer
        description:
          "Process a data file and extract information. " +
          "\n\nWhen to use: Use this when you need to read and parse structured data files. " +
          "\n\nInput requirements: " +
          "\n  - filePath must be absolute (e.g., '/Users/data/file.csv') " +
          "\n  - operation specifies what to do with the data " +
          "\n\nExample usage: " +
          "\n  filePath: '/Users/data/sales.csv', operation: 'summarize' " +
          "\n\nEdge cases: " +
          "\n  - Returns error if file doesn't exist " +
          "\n  - Large files (>10MB) are sampled, not fully processed " +
          "\n\nReturns: Processed data summary or error message",

        // Clear, descriptive parameter names
        inputSchema: z.object({
          // POKA-YOKE: Always require absolute paths to prevent mistakes
          absoluteFilePath: z
            .string()
            .describe(
              "The absolute file path starting with '/' (e.g., '/Users/data/file.csv'). " +
              "Relative paths will cause errors."
            ),

          // Clear enum of valid operations
          operation: z
            .enum(["summarize", "validate", "extract"])
            .describe(
              "The operation to perform: " +
              "'summarize' - get statistical summary, " +
              "'validate' - check data quality, " +
              "'extract' - pull specific fields"
            ),

          // Optional with clear default
          options: z
            .object({
              includeMetadata: z
                .boolean()
                .default(false)
                .describe("Include file metadata in results"),
              maxRows: z
                .number()
                .default(1000)
                .describe("Maximum rows to process (default: 1000)"),
            })
            .optional()
            .describe("Optional processing options"),
        }),

        execute: async ({ absoluteFilePath, operation, options }) => {
          console.log(`📁 Processing: ${absoluteFilePath}`);
          console.log(`   Operation: ${operation}`);

          // Validate absolute path (poka-yoke)
          if (!absoluteFilePath.startsWith("/")) {
            return {
              error:
                "File path must be absolute (start with '/'). " +
                `Received: ${absoluteFilePath}`,
            };
          }

          // Simulated processing
          return {
            success: true,
            operation,
            rowsProcessed: options?.maxRows || 1000,
            summary: `Processed ${absoluteFilePath} successfully`,
          };
        },
      }),

      // Another well-designed tool with clear boundaries
      sendNotification: tool({
        description:
          "Send a notification to a user. " +
          "\n\nWhen to use: Use when user needs to be informed of important events. " +
          "\nDO NOT use for: Routine confirmations (user will see them anyway). " +
          "\n\nPriority levels: " +
          "\n  - 'low': Info only, no sound " +
          "\n  - 'medium': Standard notification " +
          "\n  - 'high': Urgent, requires attention " +
          "\n\nExample: Send high priority notification when critical error occurs. " +
          "\n\nEdge cases: Rate limited to 5 notifications per minute per user.",

        inputSchema: z.object({
          userId: z
            .string()
            .describe("User ID in format 'user-XXXXX' (e.g., 'user-12345')"),

          message: z
            .string()
            .max(200)
            .describe(
              "Notification message (max 200 characters). Be clear and actionable."
            ),

          priority: z
            .enum(["low", "medium", "high"])
            .describe("Notification priority level"),

          // Poka-yoke: Clear types prevent mistakes
          includeActionButton: z
            .boolean()
            .default(false)
            .describe("Whether to include action button in notification"),
        }),

        execute: async ({
          userId,
          message,
          priority,
          includeActionButton,
        }) => {
          console.log(`🔔 Sending ${priority} notification to ${userId}`);
          return {
            success: true,
            notificationId: `notif-${Date.now()}`,
            deliveredAt: new Date().toISOString(),
          };
        },
      }),
    },
  });

  return result;
}

// ============================================================================
// BEST PRACTICES SUMMARY
// ============================================================================

/**
 * Key Takeaways for Agent Development:
 *
 * 1. SIMPLICITY
 *    - Start with simple prompts
 *    - Add tools only when needed
 *    - Measure before adding complexity
 *
 * 2. TRANSPARENCY
 *    - Show planning steps explicitly
 *    - Log tool usage
 *    - Make decision process visible
 *
 * 3. AGENT-COMPUTER INTERFACE (ACI)
 *    - Invest time in tool documentation (like HCI)
 *    - Clear parameter names and descriptions
 *    - Include examples and edge cases
 *    - Poka-yoke (mistake-proof) your tools
 *    - Test with many inputs to find issues
 *
 * From the article:
 * "Think about how much effort goes into human-computer interfaces (HCI),
 * and plan to invest just as much effort in creating good agent-computer
 * interfaces (ACI)."
 */

// Example usage
async function demonstrateBestPractices() {
  console.log("=== DEMONSTRATING BEST PRACTICES ===\n");

  console.log("\n1. SIMPLICITY EXAMPLE");
  console.log("=".repeat(80));
  await simpleResearchAgent("AI agents architecture");

  console.log("\n\n2. TRANSPARENCY EXAMPLE");
  console.log("=".repeat(80));
  await transparentAgent("Create a report on Q4 sales data");

  console.log("\n\n3. GOOD ACI DESIGN EXAMPLE");
  console.log("=".repeat(80));
  await wellDesignedAgent(
    "Process the sales data file and send a notification if there are any issues"
  );
}

if (import.meta.main) {
  demonstrateBestPractices().catch(console.error);
}

export { simpleResearchAgent, transparentAgent, wellDesignedAgent };

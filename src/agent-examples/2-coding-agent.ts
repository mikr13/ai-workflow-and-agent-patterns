import { openai } from "@ai-sdk/openai";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";

/**
 * Coding Agent Example
 *
 * Inspired by Anthropic's SWE-bench agent, this demonstrates:
 * - Code analysis and modification
 * - Iterative problem solving with test feedback
 * - File system operations
 * - Verifiable output through automated tests
 *
 * From the article: "Agents can now solve real GitHub issues in the SWE-bench
 * Verified benchmark based on the pull request description alone."
 *
 * Key principle: "Code solutions are verifiable through automated tests"
 */

// Simulated file system
const fileSystem = {
  "src/math.ts": `export function add(a: number, b: number): number {
  return a + b;
}

export function subtract(a: number, b: number): number {
  return a - b;
}

export function multiply(a: number, b: number): number {
  // Bug: not implemented correctly
  return 0;
}`,

  "src/math.test.ts": `import { add, subtract, multiply } from './math';

test('add function', () => {
  expect(add(2, 3)).toBe(5);
});

test('subtract function', () => {
  expect(subtract(5, 3)).toBe(2);
});

test('multiply function', () => {
  expect(multiply(3, 4)).toBe(12);
});`,
};

// Simulated test results
function runTests(): { passed: number; failed: number; failures: string[] } {
  const multiplyWorks = fileSystem["src/math.ts"].includes("return a * b");
  return {
    passed: multiplyWorks ? 3 : 2,
    failed: multiplyWorks ? 0 : 1,
    failures: multiplyWorks
      ? []
      : [
        "multiply function: Expected 12, got 0. The multiply function returns 0 instead of the product.",
      ],
  };
}

async function codingAgent(task: string) {
  console.log("🤖 Coding Agent Started");
  console.log(`Task: ${task}\n`);

  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: `You are a coding agent tasked with fixing bugs in a codebase.

Task: ${task}

Instructions:
1. First, read the relevant files to understand the code
2. Run tests to identify failures
3. Analyze the failures and identify the issue
4. Fix the code by editing the file
5. Run tests again to verify the fix
6. Provide a summary of what was fixed

Work step by step and use the provided tools.`,

    // Allow multiple iterations for test-driven fixes
    stopWhen: stepCountIs(8),

    tools: {
      // Tool to read file contents
      readFile: tool({
        description:
          "Read the contents of a file from the codebase. " +
          "Use this to examine code before making changes. " +
          "Always read files before editing to understand the context. " +
          "Input format: Provide absolute file path (e.g., 'src/math.ts')",
        inputSchema: z.object({
          filePath: z
            .string()
            .describe(
              "The absolute file path to read (e.g., 'src/math.ts')"
            ),
        }),
        execute: async ({ filePath }) => {
          console.log(`📖 Reading file: ${filePath}`);
          const content = fileSystem[filePath as keyof typeof fileSystem];
          if (!content) {
            return { error: `File not found: ${filePath}` };
          }
          return { filePath, content };
        },
      }),

      // Tool to run tests - provides "ground truth" feedback
      runTests: tool({
        description:
          "Execute all tests in the test suite and return results. " +
          "Use this to verify fixes or identify failing tests. " +
          "Returns: number of passed/failed tests and failure details. " +
          "This gives you ground truth about whether code works correctly.",
        inputSchema: z.object({
          reason: z
            .string()
            .optional()
            .describe(
              "Optional: Why you're running tests (e.g., 'initial check', 'verify fix')"
            ),
        }),
        execute: async ({ reason }) => {
          console.log(`🧪 Running tests... (${reason || "no reason given"})`);
          const testResults = runTests();
          console.log(
            `   Passed: ${testResults.passed}, Failed: ${testResults.failed}`
          );
          return testResults;
        },
      }),

      // Tool to edit files - agent takes action
      editFile: tool({
        description:
          "Edit a file in the codebase. Provide the full new content for the file. " +
          "IMPORTANT: You must provide the complete file content, not just the changes. " +
          "Best practice: Read the file first, then provide the full updated content. " +
          "The file format should maintain all existing structure and only fix the specific issue. " +
          "Avoid formatting overhead - just write clean, correct code.",
        inputSchema: z.object({
          filePath: z
            .string()
            .describe("The absolute file path to edit (e.g., 'src/math.ts')"),
          newContent: z
            .string()
            .describe(
              "The complete new content for the file, including all unchanged code"
            ),
          changeDescription: z
            .string()
            .describe("Brief description of what was changed and why"),
        }),
        execute: async ({ filePath, newContent, changeDescription }) => {
          console.log(`✏️  Editing file: ${filePath}`);
          console.log(`   Change: ${changeDescription}`);

          if (!fileSystem[filePath as keyof typeof fileSystem]) {
            return { error: `File not found: ${filePath}` };
          }

          fileSystem[filePath as keyof typeof fileSystem] = newContent;
          return {
            success: true,
            filePath,
            message: "File updated successfully",
          };
        },
      }),

      // Tool to list available files
      listFiles: tool({
        description:
          "List all files in the codebase. " +
          "Use this to discover what files exist before reading or editing them.",
        inputSchema: z.object({}),
        execute: async () => {
          console.log("📁 Listing files...");
          const files = Object.keys(fileSystem);
          return { files };
        },
      }),
    },
  });

  // Display the agent's work process (transparency)
  console.log("\n" + "=".repeat(80));
  console.log("AGENT EXECUTION TRACE");
  console.log("=".repeat(80));

  result.steps.forEach((step, index) => {
    if (step.toolCalls && step.toolCalls.length > 0) {
      console.log(`\n[Step ${index + 1}] Actions taken:`);
      step.toolCalls.forEach((call) => {
        console.log(`  → ${call.toolName}`);
        if (call.toolName === "editFile") {
          const args = "args" in call ? call.args : call.input;
          console.log(
            `    Description: ${(args as { changeDescription?: string }).changeDescription}`
          );
        }
      });
    }
  });

  console.log("\n" + "=".repeat(80));
  console.log("FINAL OUTCOME");
  console.log("=".repeat(80));
  console.log(result.text);

  // Verify the fix worked
  const finalTests = runTests();
  console.log("\n📊 Final Test Results:");
  console.log(`   ✓ Passed: ${finalTests.passed}`);
  console.log(`   ✗ Failed: ${finalTests.failed}`);

  return {
    response: result.text,
    steps: result.steps.length,
    testsFixed: finalTests.failed === 0,
  };
}

// Example usage
async function runExample() {
  await codingAgent(
    "Fix the multiply function in src/math.ts - tests are failing"
  );

  console.log("\n\n📝 Final file state:");
  console.log(fileSystem["src/math.ts"]);
}

if (import.meta.main) {
  runExample().catch(console.error);
}

export { codingAgent };

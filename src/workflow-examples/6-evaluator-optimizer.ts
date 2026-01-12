import { openai } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";

const generatorModel = openai("gpt-4-turbo");
const evaluatorModel = openai("gpt-4-turbo");

// ============================================================================
// EVALUATOR-OPTIMIZER WORKFLOW
// One LLM generates content, another evaluates and provides feedback in a loop
// ============================================================================

interface EvaluationResult {
  score: number;
  passed: boolean;
  feedback: string;
  improvements: string[];
  strengths: string[];
}

interface OptimizationIteration {
  iteration: number;
  content: string;
  evaluation: EvaluationResult;
}

interface MultiCriteriaIteration {
  iteration: number;
  content: string;
  evaluation: MultiCriteriaEvaluation;
}

// ============================================================================
// PATTERN 1: Content Quality Optimization
// ============================================================================
async function generateContent(
  prompt: string,
  previousFeedback?: string,
): Promise<string> {
  console.log("✍️ GENERATOR: Creating content...");

  const fullPrompt = previousFeedback
    ? `${prompt}

PREVIOUS ATTEMPT FEEDBACK:
${previousFeedback}

Please improve the content based on this feedback.`
    : prompt;

  const result = await generateText({
    model: generatorModel,
    prompt: fullPrompt,
  });

  console.log("✅ Content generated\n");
  return result.text;
}

async function evaluateContent(
  content: string,
  criteria: string[],
  threshold: number,
): Promise<EvaluationResult> {
  console.log("🔍 EVALUATOR: Assessing quality...");

  const result = await generateText({
    model: evaluatorModel,
    output: Output.object({
      schema: z.object({
        score: z
          .number()
          .min(0)
          .max(100)
          .describe("Overall quality score 0-100"),
        passed: z.boolean().describe("Whether content meets the threshold"),
        feedback: z.string().describe("Detailed feedback"),
        improvements: z
          .array(z.string())
          .describe("Specific improvements needed"),
        strengths: z.array(z.string()).describe("What the content does well"),
      }),
    }),
    prompt: `Evaluate this content against the following criteria:

CRITERIA:
${criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

CONTENT TO EVALUATE:
${content}

PASSING THRESHOLD: ${threshold}/100

Provide a thorough evaluation with:
- An overall score (0-100)
- Whether it passes the threshold
- Detailed feedback
- Specific improvements needed
- What the content does well

Be objective and constructive.`,
  });

  console.log(`📊 Score: ${result.output.score}/100`);
  console.log(
    `${result.output.passed ? "✅" : "❌"} ${result.output.passed ? "PASSED" : "NEEDS IMPROVEMENT"}\n`,
  );

  return result.output;
}

async function optimizeContentQuality(
  task: string,
  criteria: string[],
  threshold: number = 80,
  maxIterations: number = 3,
): Promise<OptimizationIteration[]> {
  console.log("=".repeat(70));
  console.log("🎯 Starting Content Quality Optimization\n");
  console.log(`📋 Task: ${task}`);
  console.log(`🎚️ Threshold: ${threshold}/100`);
  console.log(`🔄 Max iterations: ${maxIterations}\n`);
  console.log(`${"=".repeat(70)}\n`);

  const iterations: OptimizationIteration[] = [];
  let previousFeedback: string | undefined;

  for (let i = 0; i < maxIterations; i++) {
    console.log(`🔄 ITERATION ${i + 1}/${maxIterations}\n`);

    // Generate content
    const content = await generateContent(task, previousFeedback);

    // Evaluate content
    const evaluation = await evaluateContent(content, criteria, threshold);

    // Store iteration
    iterations.push({
      iteration: i + 1,
      content,
      evaluation,
    });

    // Check if we've met the threshold
    if (evaluation.passed) {
      console.log("🎉 Quality threshold met! Optimization complete.\n");
      break;
    }

    // Prepare feedback for next iteration
    if (i < maxIterations - 1) {
      previousFeedback = `Score: ${evaluation.score}/100

FEEDBACK:
${evaluation.feedback}

IMPROVEMENTS NEEDED:
${evaluation.improvements.map((imp, idx) => `${idx + 1}. ${imp}`).join("\n")}

STRENGTHS TO MAINTAIN:
${evaluation.strengths.map((str, idx) => `${idx + 1}. ${str}`).join("\n")}`;

      console.log("🔄 Moving to next iteration...\n");
      console.log(`${"=".repeat(70)}\n`);
    } else {
      console.log("⚠️ Max iterations reached.\n");
    }
  }

  return iterations;
}

// ============================================================================
// PATTERN 2: Code Quality Optimization
// ============================================================================

async function generateCode(
  requirements: string,
  previousFeedback?: string,
): Promise<string> {
  console.log("💻 GENERATOR: Writing code...");

  const fullPrompt = previousFeedback
    ? `Write code for: ${requirements}

PREVIOUS CODE REVIEW FEEDBACK:
${previousFeedback}

Please refactor the code to address all issues.`
    : `Write clean, production-quality code for: ${requirements}`;

  const result = await generateText({
    model: generatorModel,
    prompt: fullPrompt,
  });

  console.log("✅ Code generated\n");
  return result.text;
}

async function evaluateCode(
  code: string,
  requirements: string,
): Promise<EvaluationResult> {
  console.log("👁️ EVALUATOR: Reviewing code...");

  const result = await generateText({
    model: evaluatorModel,
    output: Output.object({
      schema: z.object({
        score: z.number().min(0).max(100),
        passed: z.boolean(),
        feedback: z.string(),
        improvements: z.array(z.string()),
        strengths: z.array(z.string()),
      }),
    }),
    prompt: `Review this code as a senior engineer:

REQUIREMENTS:
${requirements}

CODE:
${code}

Evaluate against:
1. Correctness - Does it meet requirements?
2. Code Quality - Clean, readable, maintainable?
3. Best Practices - Follows language/framework conventions?
4. Error Handling - Proper error handling and edge cases?
5. Performance - Efficient and optimized?
6. Security - No vulnerabilities?

Score out of 100. Pass if score >= 85.`,
  });

  console.log(`📊 Code Quality Score: ${result.output.score}/100`);
  console.log(
    `${result.output.passed ? "✅" : "❌"} ${result.output.passed ? "PASSED" : "NEEDS REFACTORING"}\n`,
  );

  return result.output;
}

async function optimizeCodeQuality(
  requirements: string,
  maxIterations: number = 3,
): Promise<OptimizationIteration[]> {
  console.log("=".repeat(70));
  console.log("🎯 Starting Code Quality Optimization\n");
  console.log(`📋 Requirements: ${requirements}`);
  console.log(`🔄 Max iterations: ${maxIterations}\n`);
  console.log(`${"=".repeat(70)}\n`);

  const iterations: OptimizationIteration[] = [];
  let previousFeedback: string | undefined;

  for (let i = 0; i < maxIterations; i++) {
    console.log(`🔄 ITERATION ${i + 1}/${maxIterations}\n`);

    // Generate code
    const code = await generateCode(requirements, previousFeedback);

    // Evaluate code
    const evaluation = await evaluateCode(code, requirements);

    // Store iteration
    iterations.push({
      iteration: i + 1,
      content: code,
      evaluation,
    });

    // Check if code passes review
    if (evaluation.passed) {
      console.log("🎉 Code review passed! Optimization complete.\n");
      break;
    }

    // Prepare feedback for next iteration
    if (i < maxIterations - 1) {
      previousFeedback = `REVIEW SCORE: ${evaluation.score}/100

ISSUES TO FIX:
${evaluation.improvements.map((imp, idx) => `${idx + 1}. ${imp}`).join("\n")}

KEEP THESE GOOD PARTS:
${evaluation.strengths.map((str, idx) => `${idx + 1}. ${str}`).join("\n")}

DETAILED FEEDBACK:
${evaluation.feedback}`;

      console.log("🔄 Refactoring in next iteration...\n");
      console.log(`${"=".repeat(70)}\n`);
    } else {
      console.log("⚠️ Max iterations reached.\n");
    }
  }

  return iterations;
}

// ============================================================================
// PATTERN 3: Multi-Criteria Optimization
// ============================================================================

interface MultiCriteriaEvaluation {
  criteriaScores: { [key: string]: number };
  overallScore: number;
  passed: boolean;
  feedback: string;
  criticalIssues: string[];
  recommendations: string[];
}

async function evaluateMultiCriteria(
  content: string,
  criteriaThresholds: { [key: string]: number },
): Promise<MultiCriteriaEvaluation> {
  console.log("🔍 EVALUATOR: Multi-criteria assessment...");

  const criteriaList = Object.entries(criteriaThresholds)
    .map(([name, threshold]) => `${name} (threshold: ${threshold}/100)`)
    .join("\n");

  const result = await generateText({
    model: evaluatorModel,
    output: Output.object({
      schema: z.object({
        criteriaScores: z.record(z.string(), z.number().min(0).max(100)),
        overallScore: z.number().min(0).max(100),
        passed: z.boolean(),
        feedback: z.string(),
        criticalIssues: z.array(z.string()),
        recommendations: z.array(z.string()),
      }),
    }),
    prompt: `Evaluate this content against multiple criteria:

CRITERIA AND THRESHOLDS:
${criteriaList}

CONTENT:
${content}

For each criterion, provide a score 0-100.
Overall passes only if ALL criteria meet their thresholds.
Identify critical issues and provide actionable recommendations.`,
  });

  console.log(`📊 Overall Score: ${result.output.overallScore}/100`);
  console.log("📋 Criteria Breakdown:");
  Object.entries(result.output.criteriaScores).forEach(([name, score]) => {
    const threshold = criteriaThresholds[name];
    const passed = score >= threshold;
    console.log(`   ${passed ? "✅" : "❌"} ${name}: ${score}/${threshold}`);
  });
  console.log(
    `${result.output.passed ? "✅" : "❌"} ${result.output.passed ? "ALL CRITERIA MET" : "NEEDS IMPROVEMENT"}\n`,
  );

  return result.output;
}

async function multiCriteriaOptimization(
  task: string,
  criteriaThresholds: { [key: string]: number },
  maxIterations: number = 4,
): Promise<MultiCriteriaIteration[]> {
  console.log("=".repeat(70));
  console.log("🎯 Starting Multi-Criteria Optimization\n");
  console.log(`📋 Task: ${task}`);
  console.log("📊 Criteria:");
  Object.entries(criteriaThresholds).forEach(([name, threshold]) => {
    console.log(`   - ${name}: ${threshold}/100`);
  });
  console.log(`🔄 Max iterations: ${maxIterations}\n`);
  console.log(`${"=".repeat(70)}\n`);

  const iterations: MultiCriteriaIteration[] = [];
  let previousFeedback: string | undefined;

  for (let i = 0; i < maxIterations; i++) {
    console.log(`🔄 ITERATION ${i + 1}/${maxIterations}\n`);

    // Generate content
    const content = await generateContent(task, previousFeedback);

    // Evaluate against multiple criteria
    const evaluation = await evaluateMultiCriteria(content, criteriaThresholds);

    // Store iteration
    iterations.push({
      iteration: i + 1,
      content,
      evaluation,
    });

    // Check if all criteria are met
    if (evaluation.passed) {
      console.log("🎉 All criteria met! Optimization complete.\n");
      break;
    }

    // Prepare detailed feedback
    if (i < maxIterations - 1) {
      const failedCriteria = Object.entries(evaluation.criteriaScores)
        .filter(([name, score]) => score < criteriaThresholds[name])
        .map(
          ([name, score]) =>
            `${name}: ${score}/${criteriaThresholds[name]} (gap: ${criteriaThresholds[name] - score})`,
        )
        .join("\n");

      previousFeedback = `MULTI-CRITERIA EVALUATION:

FAILED CRITERIA:
${failedCriteria}

CRITICAL ISSUES:
${evaluation.criticalIssues.map((issue, idx) => `${idx + 1}. ${issue}`).join("\n")}

RECOMMENDATIONS:
${evaluation.recommendations.map((rec, idx) => `${idx + 1}. ${rec}`).join("\n")}

DETAILED FEEDBACK:
${evaluation.feedback}

Focus on addressing the failed criteria and critical issues.`;

      console.log("🔄 Optimizing for failed criteria...\n");
      console.log(`${"=".repeat(70)}\n`);
    } else {
      console.log("⚠️ Max iterations reached.\n");
    }
  }

  return iterations;
}

// ============================================================================
// EXAMPLES
// ============================================================================

async function example1() {
  console.log("\n\n");
  console.log("═".repeat(70));
  console.log("EXAMPLE 1: Content Quality Optimization");
  console.log(`${"═".repeat(70)}\n`);

  const iterations = await optimizeContentQuality(
    "Write a professional email to a client explaining a project delay",
    [
      "Professional tone and language",
      "Clear explanation of the delay",
      "Takes accountability",
      "Provides a new timeline",
      "Maintains client confidence",
      "Proper email structure",
    ],
    80,
    3,
  );

  console.log("=".repeat(70));
  console.log("📈 OPTIMIZATION RESULTS\n");

  iterations.forEach((iter) => {
    console.log(`Iteration ${iter.iteration}:`);
    console.log(`  Score: ${iter.evaluation.score}/100`);
    console.log(
      `  Status: ${iter.evaluation.passed ? "✅ PASSED" : "❌ NEEDS WORK"}`,
    );
  });

  console.log(
    `\n🎯 Final Score: ${iterations[iterations.length - 1].evaluation.score}/100`,
  );
  console.log("\n📝 FINAL CONTENT:\n");
  console.log(iterations[iterations.length - 1].content);
}

async function example2() {
  console.log("\n\n");
  console.log("═".repeat(70));
  console.log("EXAMPLE 2: Code Quality Optimization");
  console.log(`${"═".repeat(70)}\n`);

  const iterations = await optimizeCodeQuality(
    "Create a TypeScript function that validates email addresses with proper error handling, input sanitization, and comprehensive tests",
    3,
  );

  console.log("=".repeat(70));
  console.log("📈 OPTIMIZATION RESULTS\n");

  iterations.forEach((iter) => {
    console.log(`Iteration ${iter.iteration}:`);
    console.log(`  Score: ${iter.evaluation.score}/100`);
    console.log(
      `  Status: ${iter.evaluation.passed ? "✅ PASSED" : "❌ NEEDS REFACTORING"}`,
    );
    if (iter.evaluation.improvements.length > 0) {
      console.log(`  Issues: ${iter.evaluation.improvements.length}`);
    }
  });

  console.log(
    `\n🎯 Final Score: ${iterations[iterations.length - 1].evaluation.score}/100`,
  );
  console.log("\n💻 FINAL CODE:\n");
  console.log(iterations[iterations.length - 1].content);
}

async function example3() {
  console.log("\n\n");
  console.log("═".repeat(70));
  console.log("EXAMPLE 3: Multi-Criteria Optimization");
  console.log(`${"═".repeat(70)}\n`);

  const iterations = await multiCriteriaOptimization(
    "Write a product description for a high-end wireless headphone",
    {
      Persuasiveness: 85,
      Clarity: 80,
      SEO_Optimization: 75,
      Technical_Accuracy: 85,
      Emotional_Appeal: 80,
    },
    4,
  );

  console.log("=".repeat(70));
  console.log("📈 OPTIMIZATION RESULTS\n");

  iterations.forEach((iter) => {
    console.log(`Iteration ${iter.iteration}:`);
    console.log(`  Overall: ${iter.evaluation.overallScore}/100`);
    console.log(
      `  Status: ${iter.evaluation.passed ? "✅ ALL CRITERIA MET" : "❌ SOME CRITERIA FAILED"}`,
    );
  });

  const final = iterations[iterations.length - 1];
  console.log(`\n🎯 Final Overall Score: ${final.evaluation.overallScore}/100`);
  console.log("\n📝 FINAL CONTENT:\n");
  console.log(final.content);
  console.log("\n📊 Final Criteria Scores:");
  Object.entries(final.evaluation.criteriaScores).forEach(([name, score]) => {
    console.log(`   ${name}: ${score}/100`);
  });
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  // Run one example at a time (uncomment to test others)
  await example1();
  await example2();
  await example3();
}

main();

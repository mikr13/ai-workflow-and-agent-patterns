import { openai } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";

const orchestratorModel = openai("gpt-4-turbo");
const workerModel = openai("gpt-4-turbo");

// ============================================================================
// ORCHESTRATOR: Plans and coordinates work
// ============================================================================

interface Task {
  id: string;
  type: string;
  description: string;
  input: string;
  dependencies: string[];
}

interface WorkPlan {
  tasks: Task[];
  reasoning: string;
}

async function orchestratorPlan(userRequest: string): Promise<WorkPlan> {
  console.log("🎯 ORCHESTRATOR: Planning work...\n");

  const result = await generateText({
    model: orchestratorModel,
    output: Output.object({
      schema: z.object({
        tasks: z.array(
          z.object({
            id: z.string(),
            type: z.enum([
              "research",
              "analysis",
              "writing",
              "coding",
              "calculation",
              "review",
            ]),
            description: z.string(),
            input: z.string(),
            dependencies: z.array(z.string()),
          }),
        ),
        reasoning: z.string(),
      }),
    }),
    prompt: `You are an orchestrator AI that breaks down complex requests into subtasks.
    
    User request: "${userRequest}"
    
    Break this into 2-5 specific tasks that workers can execute.
    - Each task should be independent or have clear dependencies
    - Tasks can run in parallel if they have no dependencies
    - Be specific about what each task should accomplish
    - Use task IDs like "task_1", "task_2", etc.
    
    Return a work plan with tasks and your reasoning.`,
  });

  console.log(`📋 Plan created: ${result.output.tasks.length} tasks`);
  console.log(`💭 Reasoning: ${result.output.reasoning}\n`);

  result.output.tasks.forEach((task, i) => {
    console.log(`Task ${i + 1} [${task.id}]: ${task.type}`);
    console.log(`  Description: ${task.description}`);
    console.log(
      `  Dependencies: ${task.dependencies.length > 0 ? task.dependencies.join(", ") : "none"}\n`,
    );
  });

  return result.output;
}

// ============================================================================
// WORKERS: Execute specific tasks
// ============================================================================

async function researchWorker(taskInput: string): Promise<string> {
  console.log("📚 WORKER (Research): Executing...");

  const result = await generateText({
    model: workerModel,
    prompt: `You are a research specialist. Research this topic:
    
    ${taskInput}
    
    Provide key facts, data points, and relevant information.
    Be thorough but concise (2-3 paragraphs).`,
  });

  console.log("✅ Research complete\n");
  return result.text;
}

async function analysisWorker(taskInput: string): Promise<string> {
  console.log("🔬 WORKER (Analysis): Executing...");

  const result = await generateText({
    model: workerModel,
    prompt: `You are an analysis specialist. Analyze this information:
    
    ${taskInput}
    
    Provide insights, patterns, and conclusions.
    Be analytical and objective.`,
  });

  console.log("✅ Analysis complete\n");
  return result.text;
}

async function writingWorker(taskInput: string): Promise<string> {
  console.log("✍️ WORKER (Writing): Executing...");

  const result = await generateText({
    model: workerModel,
    prompt: `You are a writing specialist. Write content based on:
    
    ${taskInput}
    
    Create clear, engaging, well-structured content.`,
  });

  console.log("✅ Writing complete\n");
  return result.text;
}

async function codingWorker(taskInput: string): Promise<string> {
  console.log("💻 WORKER (Coding): Executing...");

  const result = await generateText({
    model: workerModel,
    prompt: `You are a coding specialist. Write code for:
    
    ${taskInput}
    
    Provide clean, well-commented code with explanations.`,
  });

  console.log("✅ Coding complete\n");
  return result.text;
}

async function calculationWorker(taskInput: string): Promise<string> {
  console.log("🔢 WORKER (Calculation): Executing...");

  const result = await generateText({
    model: workerModel,
    prompt: `You are a calculation specialist. Perform calculations for:
    
    ${taskInput}
    
    Show your work and provide the final result.`,
  });

  console.log("✅ Calculation complete\n");
  return result.text;
}

async function reviewWorker(taskInput: string): Promise<string> {
  console.log("👁️ WORKER (Review): Executing...");

  const result = await generateText({
    model: workerModel,
    prompt: `You are a review specialist. Review this content:
    
    ${taskInput}
    
    Check for quality, accuracy, and completeness.
    Provide feedback and a final verdict.`,
  });

  console.log("✅ Review complete\n");
  return result.text;
}

// Worker dispatcher
async function executeTask(
  task: Task,
  completedTasks: Map<string, string>,
): Promise<string> {
  // Build input with dependency results
  let fullInput = task.input;

  if (task.dependencies.length > 0) {
    fullInput += "\n\nContext from previous tasks:\n";
    task.dependencies.forEach((depId) => {
      const depResult = completedTasks.get(depId);
      if (depResult) {
        fullInput += `\n[${depId}]: ${depResult}\n`;
      }
    });
  }

  // Route to appropriate worker
  switch (task.type) {
    case "research":
      return await researchWorker(fullInput);
    case "analysis":
      return await analysisWorker(fullInput);
    case "writing":
      return await writingWorker(fullInput);
    case "coding":
      return await codingWorker(fullInput);
    case "calculation":
      return await calculationWorker(fullInput);
    case "review":
      return await reviewWorker(fullInput);
    default:
      throw new Error(`Unknown task type: ${task.type}`);
  }
}

// ============================================================================
// ORCHESTRATOR: Synthesizes results
// ============================================================================

async function orchestratorSynthesize(
  userRequest: string,
  workPlan: WorkPlan,
  results: Map<string, string>,
): Promise<string> {
  console.log("🎯 ORCHESTRATOR: Synthesizing results...\n");

  const resultsText = Array.from(results.entries())
    .map(([id, result]) => `${id}: ${result}`)
    .join("\n\n");

  const synthesis = await generateText({
    model: orchestratorModel,
    prompt: `You are an orchestrator AI synthesizing worker results.
    
    Original request: "${userRequest}"
    
    Work plan: ${workPlan.reasoning}
    
    Worker results:
    ${resultsText}
    
    Synthesize these results into a cohesive, comprehensive response that fully addresses the user's request.
    Be clear, organized, and ensure all parts work together seamlessly.`,
  });

  console.log("✅ Synthesis complete\n");
  return synthesis.text;
}

// ============================================================================
// MAIN ORCHESTRATION LOOP
// ============================================================================

async function orchestratorWorkersWorkflow(
  userRequest: string,
): Promise<string> {
  console.log("=".repeat(70));
  console.log("🚀 Starting Orchestrator-Workers Workflow\n");
  console.log(`📥 User Request: "${userRequest}"\n`);
  console.log(`${"=".repeat(70)}\n`);

  // Step 1: Orchestrator creates work plan
  const workPlan = await orchestratorPlan(userRequest);

  console.log(`${"=".repeat(70)}\n`);

  // Step 2: Execute tasks (respecting dependencies)
  const completedTasks = new Map<string, string>();

  // Helper: Check if task dependencies are met
  const canExecute = (task: Task): boolean => {
    return task.dependencies.every((depId) => completedTasks.has(depId));
  };

  // Execute tasks in waves (parallel when possible)
  while (completedTasks.size < workPlan.tasks.length) {
    // Find all tasks that can execute now
    const readyTasks = workPlan.tasks.filter(
      (task) => !completedTasks.has(task.id) && canExecute(task),
    );

    if (readyTasks.length === 0) {
      throw new Error("Deadlock: No tasks can execute. Check dependencies.");
    }

    console.log(`🔄 Executing ${readyTasks.length} task(s) in parallel...\n`);

    // Execute ready tasks in parallel
    const results = await Promise.all(
      readyTasks.map(async (task) => {
        const result = await executeTask(task, completedTasks);
        return { id: task.id, result };
      }),
    );

    // Store results
    results.forEach(({ id, result }) => {
      completedTasks.set(id, result);
    });
  }

  console.log(`${"=".repeat(70)}\n`);

  // Step 3: Orchestrator synthesizes final result
  const finalResult = await orchestratorSynthesize(
    userRequest,
    workPlan,
    completedTasks,
  );

  console.log("=".repeat(70));
  console.log("🎉 Workflow Complete\n");

  return finalResult;
}

// ============================================================================
// EXAMPLES
// ============================================================================

async function example1() {
  const result = await orchestratorWorkersWorkflow(
    "Create a comprehensive business plan for a coffee shop, including market research, financial projections, and a marketing strategy.",
  );

  console.log("📄 FINAL RESULT:\n");
  console.log(result);
}

async function example2() {
  const result = await orchestratorWorkersWorkflow(
    "Analyze the impact of AI on healthcare. Research current applications, analyze the benefits and risks, and write a summary with recommendations.",
  );

  console.log("📄 FINAL RESULT:\n");
  console.log(result);
}

async function example3() {
  const result = await orchestratorWorkersWorkflow(
    "Build a simple calculator app. Research best practices, write the code, and review it for quality.",
  );

  console.log("📄 FINAL RESULT:\n");
  console.log(result);
}

async function example4() {
  const result = await orchestratorWorkersWorkflow(
    "I need to decide whether to invest in real estate or stocks. Research both options, calculate potential returns over 10 years assuming $50k initial investment, analyze the risks, and give me a recommendation.",
  );

  console.log("📄 FINAL RESULT:\n");
  console.log(result);
}

// Run one example
async function main() {
  await example1();
  // You can uncomment others to test different scenarios
  await example2();
  await example3();
  await example4();
}

main();

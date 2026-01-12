import { spawn } from "node:child_process";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline";

// Workflow options with their metadata
const workflows = [
  {
    name: "0️⃣  Augmented LLM (Building Block)",
    description: "LLM enhanced with retrieval, tools, and memory",
    file: "src/workflow-examples/1-augmented-llm.ts",
    key: "0",
  },
  {
    name: "1️⃣  Prompt Chaining",
    description: "Sequential steps with validation gates",
    file: "src/workflow-examples/2-prompt-chaining-llm.ts",
    key: "1",
  },
  {
    name: "2️⃣  Routing",
    description: "Classify and route to specialized handlers",
    file: "src/workflow-examples/3-workflow-routing.ts",
    key: "2",
  },
  {
    name: "3️⃣  Parallelization",
    description: "Sectioning and voting patterns",
    file: "src/workflow-examples/4-parallelism.ts",
    key: "3",
  },
  {
    name: "4️⃣  Orchestrator-Workers",
    description: "Dynamic task delegation and synthesis",
    file: "src/workflow-examples/5-orchestrator-workers.ts",
    key: "4",
  },
  {
    name: "5️⃣  Evaluator-Optimizer",
    description: "Iterative refinement with feedback loops",
    file: "src/workflow-examples/6-evaluator-optimizer.ts",
    key: "5",
  },
  {
    name: "─────────────────────────────────",
    description: "🤖 AGENT PATTERNS (Autonomous) 🤖",
    file: "",
    key: "separator",
  },
  {
    name: "🤖  Basic Autonomous Agent",
    description: "Agent loop with environmental feedback",
    file: "src/agent-examples/1-basic-autonomous-agent.ts",
    key: "a1",
  },
  {
    name: "🤖  Coding Agent",
    description: "Test-driven bug fixing with iteration",
    file: "src/agent-examples/2-coding-agent.ts",
    key: "a2",
  },
  {
    name: "🤖  Customer Support Agent",
    description: "Multi-source data with measurable success",
    file: "src/agent-examples/3-customer-support-agent.ts",
    key: "a3",
  },
  {
    name: "🤖  Agent Best Practices",
    description: "Simplicity, transparency, ACI design",
    file: "src/agent-examples/4-agent-best-practices.ts",
    key: "a4",
  },
];

// ANSI color codes
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  gray: "\x1b[90m",
};

function clearScreen() {
  console.clear();
}

function printBanner() {
  console.log(colors.cyan + colors.bright);
  console.log(
    "╔════════════════════════════════════════════════════════════════════╗",
  );
  console.log(
    "║                                                                    ║",
  );
  console.log(
    "║           🤖 AI Workflow Patterns - Interactive Demos 🤖           ║",
  );
  console.log(
    "║                                                                    ║",
  );
  console.log(
    "╚════════════════════════════════════════════════════════════════════╝",
  );
  console.log(colors.reset);
  console.log(
    colors.dim +
    '  Based on Anthropic\'s "Building Effective Agents" research' +
    colors.reset,
  );
  console.log();
}

function printMenu(selectedIndex: number, scrollOffset: number) {
  const visibleItems = 10; // Show 10 items at a time to accommodate both sections
  const start = scrollOffset;
  const end = Math.min(start + visibleItems, workflows.length);

  console.log(`${colors.bright}  Select a workflow or agent to run:${colors.reset}`);
  console.log();

  // Show scroll indicator at top
  if (scrollOffset > 0) {
    console.log(
      `${colors.gray}  ▲ Scroll up for more options...${colors.reset}`,
    );
  }

  // Display visible workflows
  for (let i = start; i < end; i++) {
    const workflow = workflows[i];

    // Handle separator
    if (workflow.key === "separator") {
      console.log();
      console.log(`  ${colors.magenta}${colors.bright}${workflow.name}${colors.reset}`);
      console.log(`  ${colors.dim}${workflow.description}${colors.reset}`);
      console.log();
      continue;
    }

    const isSelected = i === selectedIndex;
    const prefix = isSelected ? `${colors.green}  ▶ ` : "    ";
    const nameColor = isSelected ? colors.bright + colors.green : colors.cyan;
    const descColor = isSelected ? colors.yellow : colors.gray;

    console.log(prefix + nameColor + workflow.name + colors.reset);
    console.log(`    ${descColor}${workflow.description}${colors.reset}`);
    console.log();
  }

  // Show scroll indicator at bottom
  if (end < workflows.length) {
    console.log(
      `${colors.gray}  ▼ Scroll down for more options...${colors.reset}`,
    );
  }

  console.log();
  console.log(
    colors.dim +
    "  Use ↑/↓ arrows to navigate, Enter to select, Q to quit" +
    colors.reset,
  );
}

async function runWorkflow(workflowFile: string, workflowName: string) {
  clearScreen();
  console.log(colors.cyan + colors.bright);
  console.log("═".repeat(70));
  console.log(`Running: ${workflowName}`);
  console.log("═".repeat(70));
  console.log(colors.reset);
  console.log();

  return new Promise<void>((resolve, reject) => {
    const child = spawn("bun", ["run", workflowFile], {
      stdio: "inherit",
      shell: true,
    });

    child.on("close", (code) => {
      console.log();
      console.log(colors.cyan + "═".repeat(70) + colors.reset);
      if (code === 0) {
        console.log(
          `${colors.green}✓ Workflow completed successfully${colors.reset}`,
        );
      } else {
        console.log(
          `${colors.yellow}⚠ Workflow exited with code ${code}${colors.reset}`,
        );
      }
      console.log(colors.cyan + "═".repeat(70) + colors.reset);
      console.log();
      console.log(
        `${colors.dim}Press Enter to return to menu...${colors.reset}`,
      );
      resolve();
    });

    child.on("error", (error) => {
      console.error(
        colors.yellow +
        `Error running workflow: ${error.message}` +
        colors.reset,
      );
      reject(error);
    });
  });
}

async function showInteractiveMenu() {
  let selectedIndex = 0;
  let scrollOffset = 0;
  const visibleItems = 10;

  const rl = createInterface({
    input,
    output,
    terminal: true,
  });

  // Enable raw mode to capture arrow keys
  if (input.isTTY) {
    input.setRawMode(true);
  }

  return new Promise<void>((resolve) => {
    const render = () => {
      clearScreen();
      printBanner();
      printMenu(selectedIndex, scrollOffset);
    };

    const handleKeypress = async (data: Buffer) => {
      const key = data.toString();

      // Handle different key inputs
      if (key === "\u0003" || key.toLowerCase() === "q") {
        // Ctrl+C or Q - quit
        cleanup();
        console.log(`${colors.yellow}\n👋 Goodbye!\n${colors.reset}`);
        process.exit(0);
      } else if (key === "\r" || key === "\n") {
        // Enter - select workflow
        const selected = workflows[selectedIndex];

        // Skip separator items
        if (selected.key === "separator" || !selected.file) {
          render();
          return;
        }

        // Remove the main keypress handler temporarily
        input.off("data", handleKeypress);

        // Disable raw mode temporarily
        if (input.isTTY) {
          input.setRawMode(false);
        }

        await runWorkflow(selected.file, selected.name);

        // Wait for user to press Enter to return to menu
        await new Promise<void>((continueResolve) => {
          const waitForEnter = (data: Buffer) => {
            const key = data.toString();
            // Accept Enter or any key to continue
            if (key === "\r" || key === "\n") {
              input.off("data", waitForEnter);
              continueResolve();
            }
          };
          input.on("data", waitForEnter);
        });

        // Re-enable raw mode
        if (input.isTTY) {
          input.setRawMode(true);
        }

        // Re-attach the main keypress handler
        input.on("data", handleKeypress);

        // Re-render the menu
        render();
      } else if (key === "\u001b[A") {
        // Up arrow
        if (selectedIndex > 0) {
          selectedIndex--;
          // Skip separator when navigating
          if (workflows[selectedIndex].key === "separator" && selectedIndex > 0) {
            selectedIndex--;
          }
          if (selectedIndex < scrollOffset) {
            scrollOffset = Math.max(0, scrollOffset - 1);
          }
          render();
        }
      } else if (key === "\u001b[B") {
        // Down arrow
        if (selectedIndex < workflows.length - 1) {
          selectedIndex++;
          // Skip separator when navigating
          if (workflows[selectedIndex].key === "separator" && selectedIndex < workflows.length - 1) {
            selectedIndex++;
          }
          if (selectedIndex >= scrollOffset + visibleItems) {
            scrollOffset = Math.min(
              workflows.length - visibleItems,
              scrollOffset + 1,
            );
          }
          render();
        }
      }
    };

    const cleanup = () => {
      input.off("data", handleKeypress);
      if (input.isTTY) {
        input.setRawMode(false);
      }
      rl.close();
      resolve();
    };

    input.on("data", handleKeypress);
    render();
  });
}

// Main execution
async function main() {
  try {
    await showInteractiveMenu();
  } catch (error) {
    console.error(`${colors.yellow}Error:`, error + colors.reset);
    process.exit(1);
  }
}

main();

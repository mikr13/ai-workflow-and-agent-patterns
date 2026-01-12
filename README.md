# AI Workflow & Agent Patterns - Learning Repository

A practical, hands-on learning repository for understanding and implementing AI agentic workflow patterns. This repo provides working code examples of different LLM workflow patterns based on [Anthropic's research on building effective agents](https://www.anthropic.com/engineering/building-effective-agents).

> **Source**: This repository is inspired by Anthropic's article "[Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)" (Published Dec 19, 2024) which shares patterns from working with dozens of teams building LLM agents across industries.

## ⚡ Quick Start

```bash
# Clone and setup
git clone <your-repo-url>
cd ai-learning
bun install

# Set your OpenAI API key
echo "OPENAI_API_KEY=your_key_here" > .env

# Launch interactive menu
bun start
```

Use arrow keys to navigate, Enter to run, Q to quit. Each workflow includes detailed console output and examples.

---

## 🎯 Purpose

This repository serves as both:

- **A learning resource** for developers wanting to understand AI workflow patterns
- **A standalone reference** with working implementations of each pattern
- **A practical guide** showing when and how to use each workflow type

## 📚 What Are Workflows?

According to Anthropic's research, **workflows** are agentic systems where LLMs and tools are orchestrated through predefined code paths. They offer:

- ✅ Predictability and consistency for well-defined tasks
- ✅ Better performance through decomposition
- ✅ Clear debugging and optimization paths
- ✅ Lower complexity than fully autonomous agents

> **Note**: This repository currently focuses on **workflow patterns**. Autonomous agent patterns will be added as learning progresses.

## 🗂️ Workflow Patterns Implemented

Each pattern is implemented as a standalone TypeScript file using the [Vercel AI SDK](https://sdk.vercel.ai/), Zod for structured outputs, and OpenAI's GPT-4 models.

| # | Pattern | File | Description | When to Use |
|---|---------|------|-------------|-------------|
| **0** | **Augmented LLM** | [`1-augmented-llm.ts`](src/workflow-examples/1-augmented-llm.ts) | LLM enhanced with retrieval, tools, and memory capabilities | Foundation for all other patterns; use when you need external data, calculations, or API integrations |
| **1** | **Prompt Chaining** | [`2-prompt-chaining-llm.ts`](src/workflow-examples/2-prompt-chaining-llm.ts) | Decomposes tasks into sequential steps where each LLM call processes the previous output | Tasks that can be cleanly decomposed into fixed subtasks; trading latency for higher accuracy |
| **2** | **Routing** | [`3-workflow-routing.ts`](src/workflow-examples/3-workflow-routing.ts) | Classifies input and directs it to specialized follow-up tasks | Complex tasks with distinct categories requiring different specialized handling |
| **3** | **Parallelization** | [`4-parallelism.ts`](src/workflow-examples/4-parallelism.ts) | Runs multiple LLM tasks simultaneously (sectioning or voting patterns) | Speed optimization through parallel execution or when multiple perspectives are needed for confidence |
| **4** | **Orchestrator-Workers** | [`5-orchestrator-workers.ts`](src/workflow-examples/5-orchestrator-workers.ts) | Central LLM breaks down tasks dynamically and delegates to worker LLMs | Complex tasks where subtasks can't be predicted upfront; requires flexible, input-dependent decomposition |
| **5** | **Evaluator-Optimizer** | [`6-evaluator-optimizer.ts`](src/workflow-examples/6-evaluator-optimizer.ts) | One LLM generates while another evaluates and provides feedback in a loop | Clear evaluation criteria exist and iterative refinement provides measurable value |

## 🔍 Pattern Details

### 0️⃣ Augmented LLM (Building Block)

**What it does**: Enhances an LLM with retrieval, tools, and memory.

**Key capabilities**:

- Database queries and retrieval
- External API calls
- Calculations and data processing
- Tool use and function calling

**Example use cases**:

- Fetching user data from a database
- Getting real-time weather information
- Performing statistical analysis
- Executing calculations

[View Implementation →](src/workflow-examples/1-augmented-llm.ts)

---

### 1️⃣ Prompt Chaining

**What it does**: Breaks down tasks into a sequence where each step feeds into the next, with optional validation gates.

**Key characteristics**:

- Linear progression through defined steps
- Each LLM call processes previous output
- Programmatic validation between steps
- Trades latency for accuracy

**Example use cases**:

- Generate marketing copy → Translate to another language
- Write document outline → Validate outline → Write full document
- Customer feedback analysis pipeline

[View Implementation →](src/workflow-examples/2-prompt-chaining-llm.ts)

---

### 2️⃣ Routing

**What it does**: Classifies inputs and routes them to specialized handlers.

**Key characteristics**:

- Separation of concerns
- Specialized prompts for each category
- Can route to different models (e.g., Haiku for simple, Sonnet for complex)
- Prevents optimization conflicts

**Example use cases**:

- Customer service query classification (billing, technical, general)
- Content moderation with specialized reviewers
- Multi-language support with routing

[View Implementation →](src/workflow-examples/3-workflow-routing.ts)

---

### 3️⃣ Parallelization

**What it does**: Runs multiple LLM calls simultaneously using two patterns:

- **Sectioning**: Independent subtasks in parallel
- **Voting**: Same task multiple times for consensus

**Key characteristics**:

- Improved speed through concurrency
- Higher confidence through multiple perspectives
- Each LLM focuses on specific aspects

**Example use cases**:

- **Sectioning**: Content moderation with simultaneous guardrails checks
- **Sectioning**: Multi-aspect evaluation (accuracy, helpfulness, safety, coherence)
- **Voting**: Code security review with multiple reviewers
- **Voting**: Content appropriateness with consensus-based decisions

[View Implementation →](src/workflow-examples/4-parallelism.ts)

---

### 4️⃣ Orchestrator-Workers

**What it does**: A central orchestrator LLM plans, delegates to workers, and synthesizes results.

**Key characteristics**:

- Dynamic task decomposition (not pre-defined)
- Parallel execution of independent subtasks
- Dependency management between tasks
- Central synthesis of worker outputs

**Example use cases**:

- Complex coding tasks affecting multiple files
- Business plan creation (research + analysis + writing)
- Multi-source information gathering and analysis

[View Implementation →](src/workflow-examples/5-orchestrator-workers.ts)

---

### 5️⃣ Evaluator-Optimizer

**What it does**: Generator LLM creates content while evaluator LLM provides feedback in an iterative loop.

**Key characteristics**:

- Iterative refinement through feedback
- Clear evaluation criteria
- Quality threshold-based completion
- Multiple evaluation dimensions possible

**Example use cases**:

- Literary translation with nuance evaluation
- Code quality optimization with automated reviews
- Content creation with multi-criteria scoring (persuasiveness, clarity, SEO, etc.)
- Email writing with professionalism checks

[View Implementation →](src/workflow-examples/6-evaluator-optimizer.ts)

---

## 🚀 Getting Started

### Prerequisites

```bash
# Bun 1.0.0+ required
bun --version

# Install dependencies
bun install
```

### Environment Setup

Create a `.env` file with your OpenAI API key:

```env
OPENAI_API_KEY=your_api_key_here
```

### Running Examples

#### Interactive Mode (Recommended)

The easiest way to explore workflows is using the interactive CLI:

```bash
bun start
```

This launches an interactive menu where you can:

- 📜 Browse all available workflow patterns
- ⬆️⬇️ Navigate with arrow keys
- ✨ Select and run any workflow instantly
- 🔄 Return to menu after each demo

#### Direct Execution

You can also run workflows directly using npm scripts:

```bash
# Run specific workflows
bun run augmented-llm
bun run prompt-chaining
bun run routing
bun run parallelism
bun run orchestrator-workers
bun run evaluator-optimizer
```

Or execute files directly:

```bash
bun run src/workflow-examples/1-augmented-llm.ts
bun run src/workflow-examples/2-prompt-chaining-llm.ts
bun run src/workflow-examples/3-workflow-routing.ts
bun run src/workflow-examples/4-parallelism.ts
bun run src/workflow-examples/5-orchestrator-workers.ts
bun run src/workflow-examples/6-evaluator-optimizer.ts
```

Each file contains multiple examples. You can uncomment different examples in the `main()` function to test various scenarios.

## 🛠️ Technology Stack

- **TypeScript**: Type-safe implementation
- **[Vercel AI SDK](https://sdk.vercel.ai/)**: LLM orchestration and tool use
- **Zod**: Runtime type validation and structured outputs
- **OpenAI GPT-4**: Turbo models for generation and evaluation

## 📖 Key Principles (from Anthropic)

1. **Start Simple**: Use the simplest solution possible, only add complexity when needed
2. **Measure Performance**: Add complexity only when it demonstrably improves outcomes
3. **Clear Interfaces**: Design your tools and prompts as carefully as your code
4. **Understand Abstractions**: If using frameworks, ensure you understand what's underneath

### When to Use Workflows vs. Agents

- **Use Workflows when**: Tasks are well-defined, you need predictability, and you can map out the steps
- **Use Agents when**: Tasks are open-ended, steps are unpredictable, and you need model-driven decision-making
- **Use Neither when**: Simple LLM calls with retrieval and examples are sufficient

## 🔬 Learning Path

**Recommended order**:

1. Start with **Augmented LLM** to understand the foundation
2. Explore **Prompt Chaining** for sequential workflows
3. Learn **Routing** for classification-based systems
4. Understand **Parallelization** for concurrent operations
5. Study **Orchestrator-Workers** for dynamic decomposition
6. Master **Evaluator-Optimizer** for iterative refinement
7. *(Coming soon)* Autonomous agents

## 📚 Additional Resources

- **Anthropic's Article**: [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- **Anthropic Cookbook**: [Agent workflow patterns](https://platform.claude.com/cookbook/patterns-agents-basic-workflows)
- **Vercel AI SDK Docs**: [https://sdk.vercel.ai/](https://sdk.vercel.ai/)
- **Model Context Protocol**: [https://modelcontextprotocol.io/](https://modelcontextprotocol.io/)

## 🤝 Contributing

This is a learning repository. Feel free to:

- Open issues for questions or clarifications
- Submit PRs with improvements or additional examples
- Share your own workflow implementations
- Suggest new patterns to explore

## 📝 License

MIT License - Feel free to use these examples for learning and development.

---

## 🎓 About This Repository

Built as a learning project to understand modern AI workflow patterns and agentic systems. The implementations prioritize clarity and education over production optimization.

**Status**: 🟢 Active development - Workflow patterns complete, Agent patterns coming soon

---

### Citation

If you find this repository helpful, please cite the original Anthropic research:

```
Schluntz, E., & Zhang, B. (2024, December 19). Building effective agents. 
Anthropic. https://www.anthropic.com/engineering/building-effective-agents
```

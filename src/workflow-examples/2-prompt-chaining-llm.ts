import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

const model = openai("gpt-4-turbo");

// Gate functions - validate intermediate results
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function validateSentiment(sentiment: string): boolean {
  const valid = ["positive", "negative", "neutral"];
  return valid.some((v) => sentiment.toLowerCase().includes(v));
}

function validateEmailFormat(email: string): boolean {
  return email.includes("Subject:") && email.includes("Body:");
}

function validateSummaryLength(summary: string): boolean {
  const wordCount = summary.split(/\s+/).length;
  return wordCount >= 10 && wordCount <= 100;
}

// Workflow: Customer feedback processing pipeline
async function customerFeedbackWorkflow(feedback: string) {
  console.log("🚀 Starting workflow...\n");

  // Step 1: Analyze sentiment
  console.log("Step 1: Analyzing sentiment...");
  const step1 = await generateText({
    model,
    prompt: `Analyze the sentiment of this customer feedback. 
    Respond with only: "positive", "negative", or "neutral" followed by a brief reason.
    
    Feedback: ${feedback}`,
  });

  console.log(`Result: ${step1.text}\n`);

  // Gate 1: Validate sentiment
  if (!validateSentiment(step1.text)) {
    throw new ValidationError("Gate 1 failed: Invalid sentiment format");
  }
  console.log("✅ Gate 1 passed: Valid sentiment\n");

  // Step 2: Extract key issues
  console.log("Step 2: Extracting key issues...");
  const step2 = await generateText({
    model,
    prompt: `Based on this sentiment analysis: "${step1.text}"
    
    Extract 2-3 key issues or points from this feedback:
    ${feedback}
    
    List them as bullet points.`,
  });

  console.log(`Result: ${step2.text}\n`);

  // Gate 2: Validate issues extracted
  const issueCount = (step2.text.match(/[-•*]/g) || []).length;
  if (issueCount < 2 || issueCount > 3) {
    throw new ValidationError("Gate 2 failed: Expected 2-3 issues");
  }
  console.log("✅ Gate 2 passed: Correct number of issues\n");

  // Step 3: Generate action items
  console.log("Step 3: Generating action items...");
  const step3 = await generateText({
    model,
    prompt: `Given this sentiment: "${step1.text}"
    And these key issues: ${step2.text}
    
    Generate 2-3 specific action items to address these issues.
    Format as numbered list.`,
  });

  console.log(`Result: ${step3.text}\n`);

  // Gate 3: Validate action items
  const actionCount = (step3.text.match(/^\d+\./gm) || []).length;
  if (actionCount < 2) {
    throw new ValidationError("Gate 3 failed: Not enough action items");
  }
  console.log("✅ Gate 3 passed: Valid action items\n");

  // Step 4: Create summary report
  console.log("Step 4: Creating summary report...");
  const step4 = await generateText({
    model,
    prompt: `Create a concise executive summary (30-50 words) combining:
    - Sentiment: ${step1.text}
    - Issues: ${step2.text}
    - Actions: ${step3.text}
    
    Make it clear and actionable.`,
  });

  console.log(`Result: ${step4.text}\n`);

  // Gate 4: Validate summary length
  if (!validateSummaryLength(step4.text)) {
    throw new ValidationError("Gate 4 failed: Summary length out of range");
  }
  console.log("✅ Gate 4 passed: Valid summary length\n");

  // Step 5: Generate response email
  console.log("Step 5: Generating customer response email...");
  const step5 = await generateText({
    model,
    prompt: `Write a professional response email to the customer based on:
    - Sentiment: ${step1.text}
    - Action items: ${step3.text}
    
    Format as:
    Subject: [subject line]
    Body: [email body]
    
    Keep it empathetic and solution-focused.`,
  });

  console.log(`Result: ${step5.text}\n`);

  // Gate 5: Validate email format
  if (!validateEmailFormat(step5.text)) {
    throw new ValidationError("Gate 5 failed: Invalid email format");
  }
  console.log("✅ Gate 5 passed: Valid email format\n");

  // Return complete workflow results
  return {
    sentiment: step1.text,
    issues: step2.text,
    actions: step3.text,
    summary: step4.text,
    email: step5.text,
    status: "completed",
    stepsCompleted: 5,
  };
}

// Alternative workflow: Content generation pipeline
async function contentGenerationWorkflow(topic: string, tone: string) {
  console.log("🚀 Starting content generation workflow...\n");

  // Step 1: Research outline
  const step1 = await generateText({
    model,
    prompt: `Create a blog post outline about "${topic}". 
    Include 3-5 main sections. Just list the section titles.`,
  });

  console.log("Step 1 - Outline:", step1.text, "\n");

  // Gate: Check outline has sections
  const sectionCount = step1.text.split("\n").filter((l) => l.trim()).length;
  if (sectionCount < 3 || sectionCount > 5) {
    throw new ValidationError("Expected 3-5 sections in outline");
  }
  console.log("✅ Gate passed: Valid outline\n");

  // Step 2: Expand first section (chaining the outline)
  const step2 = await generateText({
    model,
    prompt: `Using this outline: ${step1.text}
    
    Write 2-3 paragraphs for the first section.
    Tone: ${tone}`,
  });

  console.log("Step 2 - First section:", step2.text, "\n");

  // Gate: Check paragraph count
  const paragraphs = step2.text.split("\n\n").filter((p) => p.trim()).length;
  if (paragraphs < 2) {
    throw new ValidationError("Need at least 2 paragraphs");
  }
  console.log("✅ Gate passed: Sufficient content\n");

  // Step 3: Generate SEO metadata (chaining previous outputs)
  const step3 = await generateText({
    model,
    prompt: `Based on this outline: ${step1.text}
    And this content: ${step2.text}
    
    Generate:
    - Meta title (50-60 chars)
    - Meta description (150-160 chars)
    - 3 relevant keywords`,
  });

  console.log("Step 3 - SEO metadata:", step3.text, "\n");

  return {
    outline: step1.text,
    content: step2.text,
    seo: step3.text,
    status: "completed",
  };
}

// Run examples
async function main() {
  try {
    // Example 1: Customer feedback workflow
    const feedback = `The product quality is great, but the delivery took 3 weeks 
    and customer service was unresponsive. Very frustrated with the wait time.`;

    const result1 = await customerFeedbackWorkflow(feedback);
    console.log("📊 Final Results:", result1);
  } catch (error) {
    if (error instanceof ValidationError) {
      console.error("❌ Workflow failed:", error.message);
    } else {
      console.error("❌ Error:", error);
    }
  }

  console.log(`\n${"=".repeat(60)}\n`);

  try {
    // Example 2: Content generation workflow
    const result2 = await contentGenerationWorkflow(
      "AI in Healthcare",
      "professional but accessible",
    );
    console.log("📊 Content Results:", result2);
  } catch (error) {
    if (error instanceof ValidationError) {
      console.error("❌ Workflow failed:", error.message);
    } else {
      console.error("❌ Error:", error);
    }
  }
}

main();

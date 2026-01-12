import { openai } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";

const model = openai("gpt-4-turbo");

// Router: Classifies incoming requests
async function routeRequest(userInput: string) {
  console.log("🔀 Routing request...\n");

  const result = await generateText({
    model,
    output: Output.object({
      schema: z.object({
        category: z.enum([
          "technical_support",
          "billing_inquiry",
          "product_question",
          "complaint",
          "feature_request",
          "general_inquiry",
        ]),
        urgency: z.enum(["low", "medium", "high"]),
        reasoning: z.string(),
      }),
    }),
    prompt: `Classify this customer request into a category and urgency level:
    
    "${userInput}"
    
    Consider the intent, tone, and content to determine the best category and urgency.`,
  });

  console.log(`📋 Category: ${result.output.category}`);
  console.log(`⚡ Urgency: ${result.output.urgency}`);
  console.log(`💭 Reasoning: ${result.output.reasoning}\n`);

  return result.output;
}

// Specialized Handler 1: Technical Support
async function handleTechnicalSupport(input: string, urgency: string) {
  console.log("🔧 Routing to Technical Support Handler...\n");

  const result = await generateText({
    model,
    prompt: `You are a technical support specialist. Analyze this technical issue:
    
    "${input}"
    
    Provide:
    1. Likely cause of the issue
    2. Step-by-step troubleshooting steps
    3. Workarounds if available
    4. Whether to escalate to engineering
    
    Urgency level: ${urgency}
    ${urgency === "high" ? "Prioritize quick resolution steps." : ""}`,
  });

  return {
    handler: "technical_support",
    response: result.text,
    suggestedActions: ["Create support ticket", "Assign to tech team"],
  };
}

// Specialized Handler 2: Billing Inquiry
async function handleBillingInquiry(input: string, _: string) {
  console.log("💳 Routing to Billing Handler...\n");

  const result = await generateText({
    model,
    prompt: `You are a billing specialist. Handle this billing inquiry:
    
    "${input}"
    
    Provide:
    1. Explanation of charges or billing cycle
    2. Relevant policy information
    3. Steps to resolve any discrepancies
    4. Refund eligibility if applicable
    
    Be empathetic and clear about financial matters.`,
  });

  return {
    handler: "billing_inquiry",
    response: result.text,
    suggestedActions: ["Check billing system", "Process refund if needed"],
  };
}

// Specialized Handler 3: Product Question
async function handleProductQuestion(input: string, _: string) {
  console.log("📦 Routing to Product Specialist...\n");

  const result = await generateText({
    model,
    prompt: `You are a product specialist. Answer this product question:
    
    "${input}"
    
    Provide:
    1. Detailed product information
    2. Use cases and benefits
    3. Comparison with alternatives if relevant
    4. Recommendations based on their needs
    
    Be informative and help them make the best decision.`,
  });

  return {
    handler: "product_question",
    response: result.text,
    suggestedActions: ["Send product documentation", "Offer demo"],
  };
}

// Specialized Handler 4: Complaint
async function handleComplaint(input: string, urgency: string) {
  console.log("⚠️ Routing to Complaint Resolution...\n");

  const result = await generateText({
    model,
    prompt: `You are a customer success manager handling complaints. Address this complaint:
    
    "${input}"
    
    Provide:
    1. Acknowledgment of their frustration
    2. Explanation of what went wrong (if known)
    3. Concrete steps to make it right
    4. Compensation or goodwill gesture if appropriate
    
    Urgency: ${urgency}
    ${urgency === "high" ? "This is escalated - offer immediate resolution." : ""}
    
    Be empathetic, take ownership, and focus on resolution.`,
  });

  return {
    handler: "complaint",
    response: result.text,
    suggestedActions: [
      "Escalate to manager",
      "Offer compensation",
      "Follow up in 24h",
    ],
  };
}

// Specialized Handler 5: Feature Request
async function handleFeatureRequest(input: string, _: string) {
  console.log("💡 Routing to Product Management...\n");

  const result = await generateText({
    model,
    prompt: `You are a product manager handling feature requests. Respond to this request:
    
    "${input}"
    
    Provide:
    1. Acknowledgment of the request
    2. Whether similar features exist or are planned
    3. Workarounds with current features
    4. How to track this request
    
    Be encouraging and make them feel heard.`,
  });

  return {
    handler: "feature_request",
    response: result.text,
    suggestedActions: ["Add to feature backlog", "Notify product team"],
  };
}

// Specialized Handler 6: General Inquiry
async function handleGeneralInquiry(input: string, _: string) {
  console.log("📝 Routing to General Support...\n");

  const result = await generateText({
    model,
    prompt: `You are a customer service representative. Handle this general inquiry:
    
    "${input}"
    
    Provide helpful, friendly information. If you need to redirect them to 
    a specific department, explain where and why.`,
  });

  return {
    handler: "general_inquiry",
    response: result.text,
    suggestedActions: ["Send helpful resources"],
  };
}

type Result = {
  handler: string;
  response: string;
  suggestedActions: string[];
};

// Main routing workflow
async function routingWorkflow(userInput: string) {
  try {
    // Step 1: Route the request
    const route = await routeRequest(userInput);

    // Step 2: Call specialized handler based on category
    let result: Result;

    switch (route.category) {
      case "technical_support":
        result = await handleTechnicalSupport(userInput, route.urgency);
        break;
      case "billing_inquiry":
        result = await handleBillingInquiry(userInput, route.urgency);
        break;
      case "product_question":
        result = await handleProductQuestion(userInput, route.urgency);
        break;
      case "complaint":
        result = await handleComplaint(userInput, route.urgency);
        break;
      case "feature_request":
        result = await handleFeatureRequest(userInput, route.urgency);
        break;
      case "general_inquiry":
        result = await handleGeneralInquiry(userInput, route.urgency);
        break;
    }

    return {
      classification: route,
      handlerResult: result,
      status: "completed",
    };
  } catch (error) {
    console.error("❌ Routing workflow failed:", error);
    throw error;
  }
}

// Test cases demonstrating different routing paths
async function main() {
  const testCases = [
    {
      name: "Technical Issue",
      input:
        "My app keeps crashing every time I try to upload a file larger than 10MB. Error code: UPLOAD_FAILED",
    },
    {
      name: "Billing Question",
      input:
        "I was charged twice this month and I don't understand why. Can you explain my bill?",
    },
    {
      name: "Product Inquiry",
      input:
        "Does your enterprise plan include SSO and custom integrations? I need to know before buying.",
    },
    {
      name: "Complaint",
      input:
        "This is ridiculous! I've been waiting 2 weeks for support and nobody has responded. I'm canceling my subscription.",
    },
    {
      name: "Feature Request",
      input:
        "It would be great if you added dark mode and keyboard shortcuts. Many users have been asking for this.",
    },
  ];

  for (const testCase of testCases) {
    console.log("=".repeat(70));
    console.log(`\n🧪 Test Case: ${testCase.name}`);
    console.log(`📥 Input: "${testCase.input}"\n`);

    const result = await routingWorkflow(testCase.input);

    console.log("✅ Handler Response:");
    console.log(result.handlerResult.response);
    console.log(
      "\n📌 Suggested Actions:",
      result.handlerResult.suggestedActions.join(", "),
    );
    console.log("\n");
  }
}

main();

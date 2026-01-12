import { openai } from "@ai-sdk/openai";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";

/**
 * Customer Support Agent
 *
 * From Anthropic's article - Appendix 1: Agents in practice:
 * "Customer support combines familiar chatbot interfaces with enhanced
 * capabilities through tool integration... Support interactions naturally
 * follow a conversation flow while requiring access to external information
 * and actions."
 *
 * This agent demonstrates:
 * - Conversation flow with action capabilities
 * - External data integration (orders, customers, KB)
 * - Measurable success criteria (resolution)
 * - Human oversight checkpoints
 */

// Simulated databases
const customerDB = {
  "cust-123": {
    id: "cust-123",
    name: "Sarah Johnson",
    email: "sarah@email.com",
    tier: "premium",
    accountCreated: "2024-01-15",
  },
  "cust-456": {
    id: "cust-456",
    name: "Mike Chen",
    email: "mike@email.com",
    tier: "basic",
    accountCreated: "2024-06-20",
  },
};

const orderDB = {
  "ord-789": {
    id: "ord-789",
    customerId: "cust-123",
    status: "shipped",
    items: ["Laptop Stand", "USB-C Cable"],
    total: 89.99,
    orderDate: "2024-12-01",
    trackingNumber: "TRK123456789",
  },
  "ord-101": {
    id: "ord-101",
    customerId: "cust-123",
    status: "delivered",
    items: ["Wireless Mouse"],
    total: 29.99,
    orderDate: "2024-11-15",
  },
};

const knowledgeBase = {
  "return-policy": {
    title: "Return Policy",
    content:
      "Items can be returned within 30 days of delivery. Premium members get 60 days. Item must be unused and in original packaging.",
  },
  "shipping-times": {
    title: "Shipping Times",
    content:
      "Standard shipping: 5-7 business days. Premium members get free 2-day shipping on all orders.",
  },
  "refund-process": {
    title: "Refund Process",
    content:
      "Refunds are processed within 3-5 business days after we receive the returned item. Amount will be credited to original payment method.",
  },
};

const refundSystem = {
  refunds: [] as Array<{
    orderId: string;
    amount: number;
    reason: string;
    status: string;
  }>,
};

async function customerSupportAgent(customerQuery: string, customerId: string) {
  console.log("🎧 Customer Support Agent Activated");
  console.log(`Customer ID: ${customerId}`);
  console.log(`Query: ${customerQuery}\n`);

  const result = await generateText({
    model: openai("gpt-4-turbo"),
    prompt: `You are a helpful customer support agent. A customer has contacted you with a question or issue.

Customer ID: ${customerId}
Customer Query: ${customerQuery}

Your goal is to:
1. Gather necessary information about the customer and their orders
2. Look up relevant knowledge base articles
3. Provide helpful information or take appropriate actions
4. If a refund or significant action is needed, explain what you're doing and why
5. Be empathetic and professional

Use the available tools to help the customer effectively.`,

    stopWhen: stepCountIs(6),

    tools: {
      getCustomerInfo: tool({
        description:
          "Retrieve customer account information including tier, email, and account age. " +
          "Use this first to understand who you're helping and what benefits they have. " +
          "Premium customers get enhanced benefits like extended return windows.",
        inputSchema: z.object({
          customerId: z.string().describe("Customer ID (e.g., 'cust-123')"),
        }),
        execute: async ({ customerId }) => {
          console.log(`📋 Looking up customer: ${customerId}`);
          const customer =
            customerDB[customerId as keyof typeof customerDB];
          if (!customer) {
            return { error: "Customer not found" };
          }
          return customer;
        },
      }),

      getOrderHistory: tool({
        description:
          "Get order history for a customer. Returns all orders with status, items, and tracking info. " +
          "Use this when customer asks about orders, shipping, or wants to return something.",
        inputSchema: z.object({
          customerId: z.string().describe("Customer ID to look up orders for"),
        }),
        execute: async ({ customerId }) => {
          console.log(`📦 Fetching orders for: ${customerId}`);
          const orders = Object.values(orderDB).filter(
            (order) => order.customerId === customerId
          );
          return { orders, count: orders.length };
        },
      }),

      searchKnowledgeBase: tool({
        description:
          "Search the knowledge base for policy information, FAQs, and procedures. " +
          "Use this to get accurate information about policies before giving answers. " +
          "Available topics: return-policy, shipping-times, refund-process",
        inputSchema: z.object({
          topic: z
            .enum(["return-policy", "shipping-times", "refund-process"])
            .describe("The knowledge base topic to retrieve"),
        }),
        execute: async ({ topic }) => {
          console.log(`📚 Searching KB: ${topic}`);
          const article = knowledgeBase[topic];
          return article;
        },
      }),

      issueRefund: tool({
        description:
          "Issue a refund for an order. Only use this when: " +
          "1. Customer has a valid reason (defective item, wrong item, etc.) " +
          "2. Order is within return window based on customer tier " +
          "3. You've confirmed the order details " +
          "This is a significant action - explain to customer what you're doing. " +
          "For refunds over $100, you should mention this requires manager approval.",
        inputSchema: z.object({
          orderId: z.string().describe("Order ID to refund"),
          reason: z.string().describe("Reason for the refund"),
          amount: z.number().describe("Refund amount in dollars"),
        }),
        execute: async ({ orderId, reason, amount }) => {
          console.log(`💰 Processing refund: $${amount} for order ${orderId}`);
          console.log(`   Reason: ${reason}`);

          const refund = {
            orderId,
            amount,
            reason,
            status: amount > 100 ? "pending-approval" : "approved",
          };
          refundSystem.refunds.push(refund);

          return {
            success: true,
            refundId: `REF-${Date.now()}`,
            status: refund.status,
            message:
              amount > 100
                ? "Refund submitted for manager approval (amount over $100)"
                : "Refund approved and will process in 3-5 business days",
          };
        },
      }),

      updateOrderStatus: tool({
        description:
          "Update the status of an order (for issues like marking as returned). " +
          "Use when customer confirms they've shipped a return or when changing order state.",
        inputSchema: z.object({
          orderId: z.string().describe("Order ID to update"),
          newStatus: z
            .enum(["returned", "cancelled", "refunded"])
            .describe("New status for the order"),
          notes: z.string().describe("Notes about why status is changing"),
        }),
        execute: async ({ orderId, newStatus, notes }) => {
          console.log(`🔄 Updating order ${orderId} to: ${newStatus}`);
          console.log(`   Notes: ${notes}`);

          const order = orderDB[orderId as keyof typeof orderDB];
          if (!order) {
            return { error: "Order not found" };
          }

          order.status = newStatus;
          return {
            success: true,
            orderId,
            newStatus,
            message: "Order status updated successfully",
          };
        },
      }),
    },
  });

  // Show agent's decision-making process
  console.log("\n" + "=".repeat(80));
  console.log("SUPPORT INTERACTION TRACE");
  console.log("=".repeat(80));

  result.steps.forEach((step, index) => {
    if (step.toolCalls && step.toolCalls.length > 0) {
      console.log(`\n[Action ${index + 1}]`);
      step.toolCalls.forEach((call) => {
        console.log(`  Tool: ${call.toolName}`);
        if (call.toolName === "issueRefund") {
          const args = "args" in call ? call.args : call.input;
          console.log(`  ⚠️  REFUND ACTION - Amount: $${(args as { amount?: number }).amount}`);
        }
      });
    }
  });

  console.log("\n" + "=".repeat(80));
  console.log("AGENT RESPONSE TO CUSTOMER");
  console.log("=".repeat(80));
  console.log(result.text);

  // Calculate success metrics
  const toolsUsed = result.steps.reduce(
    (acc, step) => acc + (step.toolCalls?.length || 0),
    0
  );
  const actionsTaken = result.steps.filter((step) =>
    step.toolCalls?.some(
      (call) => call.toolName === "issueRefund" || call.toolName === "updateOrderStatus"
    )
  ).length;

  console.log("\n📊 Interaction Metrics:");
  console.log(`   Tools used: ${toolsUsed}`);
  console.log(`   Actions taken: ${actionsTaken}`);
  console.log(`   Steps: ${result.steps.length}`);

  return {
    response: result.text,
    resolved: true,
    actionsTaken,
  };
}

// Example scenarios
async function runExamples() {
  console.log("Scenario 1: Order status inquiry\n");
  await customerSupportAgent(
    "Hi, I want to check the status of my recent order",
    "cust-123"
  );

  console.log("\n\n" + "=".repeat(80) + "\n\n");

  console.log("Scenario 2: Return and refund request\n");
  await customerSupportAgent(
    "I received my laptop stand but it arrived damaged. I'd like to return it and get a refund.",
    "cust-123"
  );

  console.log("\n\n" + "=".repeat(80) + "\n\n");

  console.log("Scenario 3: Policy question\n");
  await customerSupportAgent(
    "What is your return policy? I might need to return an item I ordered a few weeks ago.",
    "cust-456"
  );
}

if (import.meta.main) {
  runExamples().catch(console.error);
}

export { customerSupportAgent };

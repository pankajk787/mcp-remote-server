import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { readFile } from "fs/promises";
import path from "path";
import { z } from "zod";

const app = express();
app.use(express.json());

// ── MCP Server ──────────────────────────────────────────────────────────────
const mcp = new McpServer({ name: "students-mcp", version: "1.0.0" });

// ── Resource: Refund Policy ─────────────────────────────────────────────────
mcp.resource(
  "get-refund-policy",
  "file:///example/refund-policy.txt", // just an identifier/address, not a real filesystem path that the MCP SDK reads from
  {
    title: "OKAYA Refund Policy",
    description: "This is the refund policy of OKAYA",
    mimeType: "text/plain",
  },
  async () => {
    const text = await readFile(
      path.resolve("./refund-policy.txt"),
      "utf-8"
    );
    return {
      contents: [
        {
          uri: "file:///example/refund-policy.txt",
          text,
        },
      ],
    };
  }
);

// ── Prompt: Get Students ────────────────────────────────────────────────────
mcp.prompt(
  "get-students",
  {
      limit: z
        .string()
        .describe("Number of students to be fetched from the students list - (1-10)"),
  },
  async ({ limit }) => {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Give me the list of students from the students list - I want ${limit} students.`,
          },
        },
      ],
    };
  }
);

// ── Tool: Get Students List ─────────────────────────────────────────────────
mcp.tool(
  "get_students_list",
  "Get students list from DB",
  {
    limit: z
      .number()
      .optional()
      .describe("Maximum number of students to be returned"),
  },
  async ({ limit }) => {
    const now = Date.now();

    const lastWeek  = new Date(now - 7   * 86400000).toISOString();
    const lastMonth = new Date(now - 30  * 86400000).toISOString();
    const lastYear  = new Date(now - 365 * 86400000).toISOString();
    const yesterday = new Date(now - 1   * 86400000).toISOString();

    const allStudents = [
      { id: "STU01", name: "Pankaj Kumar",    email: "pnkaj.kr.eng@gmail.com",   joinedAt: lastWeek  },
      { id: "STU02", name: "Rahul Sharma",    email: "rahul.sharma@gmail.com",   joinedAt: lastMonth },
      { id: "STU03", name: "Amit Verma",      email: "amit.verma@gmail.com",     joinedAt: lastYear  },
      { id: "STU04", name: "Sneha Gupta",     email: "sneha.gupta@gmail.com",    joinedAt: yesterday },
      { id: "STU05", name: "Priya Singh",     email: "priya.singh@gmail.com",    joinedAt: lastWeek  },
      { id: "STU06", name: "Rohit Kumar",     email: "rohit.kumar@gmail.com",    joinedAt: lastMonth },
      { id: "STU07", name: "Anjali Mehta",    email: "anjali.mehta@gmail.com",   joinedAt: lastYear  },
      { id: "STU08", name: "Vikram Patel",    email: "vikram.patel@gmail.com",   joinedAt: yesterday },
      { id: "STU09", name: "Neha Agarwal",    email: "neha.agarwal@gmail.com",   joinedAt: lastWeek  },
      { id: "STU10", name: "Karan Malhotra",  email: "karan.malhotra@gmail.com", joinedAt: lastMonth },
    ];

    const students = limit ? allStudents.slice(0, limit) : allStudents;

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(students),
        },
      ],
    };
  }
);

// ── SSE transport (one per client connection) ───────────────────────────────
const transports = {}; // sessionId → transport

app.get("/sse", async (req, res) => {
  const transport = new SSEServerTransport("/messages", res);
  transports[transport.sessionId] = transport;

  res.on("close", () => {
    delete transports[transport.sessionId];
  });

  await mcp.connect(transport);
});

app.post("/messages", async (req, res) => {
  const sessionId = req.query.sessionId;
  const transport = transports[sessionId];
  if (!transport) {
    res.status(400).json({ error: "Unknown sessionId" });
    return;
  }
  await transport.handlePostMessage(req, res, req.body);
});

// ── Health check ────────────────────────────────────────────────────────────
app.get("/", (_req, res) =>
  res.json({
    status: "ok",
    server: "students-mcp",
    tools: ["get_students_list"],
    prompts: ["get-students"],
    resources: ["get-refund-policy"],
  })
);

const PORT = process.env.PORT || 3333;
app.listen(PORT, () => {
  console.log(`✅  Students MCP server running on http://localhost:${PORT}`);
  console.log(`   SSE endpoint : http://localhost:${PORT}/sse`);
  console.log(`   POST endpoint: http://localhost:${PORT}/messages`);
});
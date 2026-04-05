# Remote MCP Server Example

A **Remote MCP server** (HTTP + SSE transport) that exposes dummy student data as tools for Claude Desktop.

---

## Tools

| Tool | Description |
|---|---|
| `get_students` | Returns all 8 students |
| `get_student_by_id` | Returns one student by numeric ID |
| `get_students_by_grade` | Filters students by grade A, B, or C |

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Run the server

```bash
npm start
# ✅  Students MCP server running on http://localhost:3333
```

The server exposes:
- **SSE endpoint:** `http://localhost:3333/sse`
- **POST endpoint:** `http://localhost:3333/messages`
- **Health check:** `http://localhost:3333/`

---

## Connect to Claude Desktop

### Option A — Using `mcp-remote` (recommended for remote/SSE servers)

Claude Desktop natively supports **stdio** MCP servers. To bridge an SSE server you use the `mcp-remote` proxy (no installation needed — `npx` handles it).

Edit your Claude Desktop config file:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`  
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "students": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "http://localhost:3333/sse"
      ]
    }
  }
}
```

Then **restart Claude Desktop**. You should see the 🔌 plug icon in the chat input, and the three student tools will be available.

### Option B — Deploy publicly (ngrok / Railway / Render)

If you want to expose the server over the internet:

```bash
# Install ngrok, then:
ngrok http 3333
```

Use the HTTPS URL ngrok gives you:

```json
{
  "mcpServers": {
    "students": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://<your-ngrok-subdomain>.ngrok-free.app/sse"
      ]
    }
  }
}
```

---

## Test it manually

```bash
# Health check
curl http://localhost:3333/

# SSE stream (open in browser or curl)
curl -N http://localhost:3333/sse
```

---

## Project structure

```
mcp-students-server/
├── server.js       # MCP server + Express HTTP layer
├── package.json
└── README.md
```

const http = require("node:http");
const { spawn } = require("node:child_process");
const path = require("node:path");
const os = require("node:os");

const root = path.resolve(__dirname, "../..");
const origin = "http://localhost:5173";

const actions = {
  swap: "swap.ts",
  open: "open-position.ts",
  collect: "collect-fees.ts",
  close: "close-position.ts",
  sync: "sync-vault.ts"
};

let busy = false;

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  const reply = (code, data) => {
    res.writeHead(code);
    res.end(JSON.stringify(data));
  };

  if (
    req.headers.host !== "127.0.0.1:8787" ||
    req.headers.origin !== origin
  ) {
    return reply(403, { error: "Forbidden origin" });
  }

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/health") {
    return reply(200, { online: true, busy, network: "devnet" });
  }

  if (req.method !== "POST" || req.url !== "/action") {
    return reply(404, { error: "Not found" });
  }

  let body = "";

  try {
    for await (const chunk of req) {
      body += chunk.toString();

      if (body.length > 4096) {
        return reply(413, { error: "Request too large" });
      }
    }

    const { action, amount } = JSON.parse(body);

    if (!Object.hasOwn(actions, action)) {
      return reply(400, { error: "Invalid action" });
    }

    if (busy) {
      return reply(409, { error: "Another operation is running" });
    }

    const args = [
      path.join(root, "node_modules/ts-node/dist/bin.js"),
      path.join(__dirname, actions[action])
    ];

    if (action === "swap") {
      if (
        typeof amount !== "string" ||
        !/^[0-9]+([.][0-9]{1,6})?$/.test(amount) ||
        Number(amount) <= 0
      ) {
        return reply(400, { error: "Invalid TOKEN_A amount" });
      }

      args.push(amount);
    }

    busy = true;

    console.log("\nRequested admin action:", action);
    console.log("Network: DEVNET");
    console.log("Review the operation before typing YES.");

    const child = spawn(process.execPath, args, {
      cwd: root,
      shell: false,
      stdio: ["inherit", "pipe", "pipe"],
      env: {
        ...process.env,
        ANCHOR_PROVIDER_URL: "https://api.devnet.solana.com",
        ANCHOR_WALLET: path.join(
          os.homedir(), ".config/solana/id.json"
        )
      }
    });

    let output = "";
    let finished = false;

    const finish = (code, data) => {
      if (finished) return;
      finished = true;
      busy = false;
      reply(code, data);
    };

    const capture = chunk => {
      const value = chunk.toString();
      process.stdout.write(value);
      output = (output + value).slice(-30000);
    };

    child.stdout.on("data", capture);
    child.stderr.on("data", capture);

    child.on("error", () => {
      finish(500, { error: "Could not start admin script" });
    });

    child.on("close", code => {
      const match = output.match(
        /(?:transaction|Swap successful):\s*([1-9A-HJ-NP-Za-km-z]{80,90})/i
      );

      const cancelled = output.includes("Cancelled");
      const success = code === 0 && !cancelled && Boolean(match);

      finish(success ? 200 : 400, {
        success,
        cancelled,
        signature: match ? match[1] : null,
        message: success
          ? "Devnet transaction completed"
          : cancelled
            ? "Operation cancelled"
            : "Check the admin terminal before retrying"
      });
    });

  } catch {
    return reply(400, { error: "Invalid request" });
  }
});

server.listen(8787, "127.0.0.1", () => {
  console.log("Solana Liquidity Vault Admin Server");
  console.log("Listening: http://127.0.0.1:8787");
  console.log("Network: DEVNET ONLY");
  console.log("Terminal approval required for transactions");
});

import http from "node:http";
import { spawn } from "node:child_process";
import process from "node:process";

const host = process.env.HOST || "127.0.0.1";
const target = process.env.PUBLIC_TARGET || "next";
const port = String(process.env.PORT || (target === "preview" ? "4310" : "3000"));
const cwd = process.cwd();

function wireOutput(stream, matcher, prefix) {
  let buffer = "";

  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }
      process.stdout.write(`${prefix}${line}\n`);
      if (matcher(line)) {
        stream.emit("matched", line);
      }
    }
  });
}

function waitForMatch(stream, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Timed out waiting for process output."));
    }, timeoutMs);

    stream.once("matched", (line) => {
      clearTimeout(timer);
      resolve(line);
    });
  });
}

function waitForHttpReady({ host: nextHost, port: nextPort, timeoutMs = 15000 }) {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get({
        host: nextHost,
        port: nextPort,
        path: "/"
      }, (res) => {
        res.resume();
        resolve();
      });

      req.on("error", () => {
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error(`Timed out waiting for http://${nextHost}:${nextPort}`));
          return;
        }

        setTimeout(attempt, 500);
      });
    };

    attempt();
  });
}

let preview = null;

if (target === "preview") {
  preview = spawn(process.execPath, ["scripts/preview-server.mjs"], {
    cwd,
    env: {
      ...process.env,
      HOST: host,
      PORT: port
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  preview.stderr.on("data", (chunk) => process.stderr.write(chunk));
  wireOutput(preview.stdout, (line) => line.includes("Preview server running at"), "[preview] ");
  await waitForMatch(preview.stdout, 15000);
} else {
  await waitForHttpReady({ host, port, timeoutMs: 15000 });
}

const tunnel = spawn("ssh", ["-o", "StrictHostKeyChecking=no", "-R", `80:${host}:${port}`, "nokey@localhost.run"], {
  cwd,
  env: process.env,
  stdio: ["ignore", "pipe", "pipe"]
});

tunnel.stderr.on("data", (chunk) => process.stderr.write(chunk));
wireOutput(tunnel.stdout, (line) => line.includes("tunneled with tls termination,"), "[tunnel] ");
const line = await waitForMatch(tunnel.stdout, 45000);
const publicUrl = line.split("tunneled with tls termination,").pop().trim();

console.log("");
console.log(`Public preview URL: ${publicUrl}`);
console.log(`Local preview URL: http://${host}:${port}`);
console.log(`Target mode: ${target}`);
console.log("Press Ctrl+C to stop the tunnel.");

function shutdown() {
  tunnel.kill("SIGTERM");
  if (preview) {
    preview.kill("SIGTERM");
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

if (preview) {
  preview.on("exit", () => {
    tunnel.kill("SIGTERM");
  });
}

tunnel.on("exit", () => {
  if (preview) {
    preview.kill("SIGTERM");
  }
});

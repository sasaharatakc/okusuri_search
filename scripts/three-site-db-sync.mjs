import { access, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const cwd = process.cwd();
const configPath = path.resolve("config/vendors.json");

function runNodeScript(scriptPath, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      cwd,
      env: {
        ...process.env,
        ...extraEnv
      },
      stdio: "inherit"
    });

    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${path.basename(scriptPath)} exited with code ${code}`));
    });

    child.on("error", reject);
  });
}

async function fileExists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

await mkdir(path.resolve("var"), { recursive: true });

const config = JSON.parse(await readFile(configPath, "utf8"));
const snapshots = (config.vendors || [])
  .flatMap((vendor) => vendor.products || [])
  .map((product) => product.localHtmlPath)
  .filter(Boolean)
  .map((filePath) => path.resolve(filePath));

const missingSnapshots = [];
for (const targetPath of snapshots) {
  if (!(await fileExists(targetPath))) {
    missingSnapshots.push(path.relative(cwd, targetPath));
  }
}

if (missingSnapshots.length) {
  console.warn(JSON.stringify({
    type: "three_site_snapshot_warning",
    message: "Some local-html snapshots are missing. The sync will still run, but those vendors will stay on their seeded DB data until snapshot files are added.",
    missingSnapshots
  }, null, 2));
}

console.log(JSON.stringify({
  step: "db_setup",
  configPath
}, null, 2));
await runNodeScript(path.resolve("scripts/setup-db.mjs"));

console.log(JSON.stringify({
  step: "daily_price_job",
  configPath
}, null, 2));
await runNodeScript(path.resolve("scripts/run-daily-price-job.mjs"), {
  PRICE_CONFIG_PATH: configPath
});

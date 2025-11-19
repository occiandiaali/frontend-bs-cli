#!/usr/bin/env node
import chalk from "chalk";
import inquirer from "inquirer";
import { execSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";

const pkg = JSON.parse(
  fs.readFileSync(new URL("./package.json", import.meta.url), "utf-8")
);

function resolveCmd(cmd) {
  return process.platform === "win32" ? `${cmd}.cmd` : cmd;
}

function checkCommandAvailable(cmd) {
  try {
    execSync(process.platform === "win32" ? `where ${cmd}` : `which ${cmd}`, {
      stdio: "ignore",
      shell: true,
    });
    return true;
  } catch {
    console.error(chalk.red(`❌ Required command "${cmd}" not found in PATH.`));
    console.error(
      chalk.yellow(
        "👉 Please ensure Node.js and npm are installed correctly and available globally."
      )
    );
    process.exit(1);
  }
}

const frameworks = {
  Angular: `${resolveCmd("npx")} --yes @angular/cli new`,
  React: `${resolveCmd("npx")} --yes create-react-app`,
  Vue: `${resolveCmd("npx")} --yes create-vue@latest`,
  // Svelte: `${resolveCmd("npx")} --yes create-svelte@latest`,
  Svelte: `${resolveCmd("npx")} --yes sv create`,
  Next: `${resolveCmd("npx")} --yes create-next-app@latest`,
  Nuxt: `${resolveCmd("npx")} --yes nuxi init`,
  Solid: `${resolveCmd("npx")} --yes create-solid@latest`,
};

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);

if (has("--version") || has("-v")) {
  console.log(pkg.version);
  process.exit(0);
}

if (has("--help") || has("-h")) {
  console.log(`
${chalk.bold.green("Frontend Bootstrap CLI")}

Usage:
  frontend-bootstrap [framework] [folderName] [options]

Options:
  -v, --version   Show CLI version
  -h, --help      Show this help message

Examples:
  frontend-bootstrap react MyApp
  frontend-bootstrap vue MyCoolApp
  frontend-bootstrap            # interactive mode
`);
  process.exit(0);
}

process.on("SIGINT", () => {
  console.log(chalk.yellow("\n👋 Setup cancelled by user."));
  process.exit(0);
});

console.log(chalk.bold.green("🚀 Welcome to Frontend Bootstrap CLI!"));

async function run() {
  let framework;
  let folderName;

  if (args.length >= 2) {
    framework = normalizeFramework(args[0]);
    folderName = args[1];

    if (!frameworks[framework]) {
      console.error(chalk.red(`❌ Unsupported framework: ${args[0]}`));
      printSupported();
      process.exit(1);
    }
  } else {
    const { chosenFramework } = await inquirer.prompt([
      {
        type: "list",
        name: "chosenFramework",
        message: "Which frontend framework would you like to bootstrap?",
        choices: [
          ...Object.keys(frameworks),
          new inquirer.Separator(),
          "Cancel",
        ],
      },
    ]);

    if (chosenFramework === "Cancel") {
      console.log(chalk.yellow("👋 Setup cancelled by user."));
      process.exit(0);
    }

    framework = chosenFramework;

    const { chosenFolder } = await inquirer.prompt([
      {
        type: "input",
        name: "chosenFolder",
        message:
          'Enter the name of the folder where the app should be created (or type "cancel" to exit):',
        default: "MyApp",
      },
    ]);

    if (["cancel", "exit"].includes(chosenFolder.trim().toLowerCase())) {
      console.log(chalk.yellow("👋 Setup cancelled by user."));
      process.exit(0);
    }

    folderName = chosenFolder.trim();
  }

  const targetPath = path.resolve(process.cwd(), folderName);
  ensureDirectory(targetPath);

  console.log(chalk.blue(`📂 Creating project in: ${targetPath}`));

  try {
    const baseCmd = frameworks[framework];
    const fullCmd = `${baseCmd} ${folderName}`;

    checkCommandAvailable(resolveCmd("npx"));

    console.log(chalk.gray(`> ${fullCmd}`));
    execSync(fullCmd, { stdio: "inherit", shell: true });
    console.log(chalk.bold.green("✅ Project created successfully!"));
  } catch (err) {
    console.error(
      chalk.red("⚠️ Error bootstrapping project:"),
      err?.message || err
    );
    process.exitCode = 1;
  }
}

function ensureDirectory(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function normalizeFramework(input) {
  const map = {
    react: "React",
    angular: "Angular",
    ng: "Angular",
    vue: "Vue",
    svelte: "Svelte",
    next: "Next",
    "next.js": "Next",
    nuxt: "Nuxt",
    "nuxt.js": "Nuxt",
    solid: "Solid",
    solidjs: "Solid",
  };
  const key = input.trim().toLowerCase();
  return map[key] || capitalize(key);
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function printSupported() {
  console.log(
    chalk.gray(`Supported frameworks: ${Object.keys(frameworks).join(", ")}`)
  );
}

run();

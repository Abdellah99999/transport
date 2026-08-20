const { spawn } = require("child_process");
const path = require("path");

console.log("\n=======================================================");
console.log("🚀 DÉMARRAGE SIMULTANÉ FRONTEND & BACKEND (TIZLA DELIVERY)");
console.log("=======================================================\n");

// 1. Démarrer le Backend sur le port 5000
const backend = spawn("npx", ["ts-node", "src/server.ts"], {
  cwd: path.join(__dirname, "backend"),
  shell: true,
  stdio: "inherit",
  env: { ...process.env, PORT: "5000" }
});

// 2. Démarrer le Frontend sur le port 3000
const frontend = spawn("npx", ["next", "dev", "-p", "3000"], {
  cwd: path.join(__dirname, "frontend"),
  shell: true,
  stdio: "inherit",
  env: { ...process.env, PORT: "3000" }
});

process.on("SIGINT", () => {
  backend.kill();
  frontend.kill();
  process.exit();
});

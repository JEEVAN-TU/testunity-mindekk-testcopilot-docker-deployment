// module.exports = {
//     apps: [
//       {
//         name: "tb-copilot-backend",
//         script: "src/index.ts",
//         interpreter: "ts-node",
//         autorestart: true,
//         instances: "max", // Use all available CPU cores
//         exec_mode: "cluster", // Enable clustering
//         // env: {
//         //   NODE_ENV: "production", // You can adjust this per environment
//         // },
//       },
//     ],
//   };

module.exports = {
  apps: [
    {
      name: "tb-copilot-backend",
      script: "npm",
      args: "run dev",
      autorestart: true,
      instances: 1,
      exec_mode: "fork",
      cwd: "/Users/testunity/Documents/copilot/testcopilot-backend",
      env: {
        NODE_ENV: "development",
        PORT: 3001
      }
    },
    {
      name: "tb-copilot-frontend",
      script: "npm",
      args: "run dev",
      autorestart: true,
      instances: 1,
      exec_mode: "fork",
      cwd: "/Users/testunity/Documents/copilot/testcopilot-frontend",
      env: {
        NODE_ENV: "development",
        PORT: 3000
      }
    }
  ],
};

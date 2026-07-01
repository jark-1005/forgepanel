import fs from "fs";
import path from "path";

const moduleName = process.argv[2];

if (!moduleName) {
  console.log("Usage: npm run make:module <module-name>");
  process.exit(1);
}

const base = path.join(process.cwd(), "modules", moduleName);

const folders = [
  "controllers",
  "services",
  "repositories",
  "routes",
  "validators",
  "helpers",
  "constants",
  "events",
  "sockets",
];

folders.forEach((folder) => {
  fs.mkdirSync(path.join(base, folder), {
    recursive: true,
  });
});

const files = [
  {
    folder: "controllers",
    name: `${moduleName}.controller.js`,
  },
  {
    folder: "services",
    name: `${moduleName}.service.js`,
  },
  {
    folder: "repositories",
    name: `${moduleName}.repository.js`,
  },
  {
    folder: "routes",
    name: `${moduleName}.routes.js`,
  },
  {
    folder: "validators",
    name: `${moduleName}.validator.js`,
  },
  {
    folder: "helpers",
    name: `${moduleName}.helpers.js`,
  },
  {
    folder: "constants",
    name: `${moduleName}.constants.js`,
  },
  {
    folder: "events",
    name: `${moduleName}.events.js`,
  },
  {
    folder: "sockets",
    name: `${moduleName}.socket.js`,
  },
];

files.forEach((file) => {
  const filePath = path.join(base, file.folder, file.name);

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(
      filePath,
`// ${file.name}

export default {};
`
    );
  }
});

const indexPath = path.join(base, "index.js");

if (!fs.existsSync(indexPath)) {
  fs.writeFileSync(
    indexPath,
`export { default as controller } from "./controllers/${moduleName}.controller.js";
export { default as service } from "./services/${moduleName}.service.js";
export { default as repository } from "./repositories/${moduleName}.repository.js";
`
  );
}

console.log(`✅ Module '${moduleName}' created successfully.`);
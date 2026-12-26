if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_GIT_COMMIT_REF === "main") {
  // Load the same importer and encryption code used by the Community server.
  const fs = require("node:fs");
  const ts = require("typescript");

  require.extensions[".ts"] = (module, filename) => {
    const source = fs.readFileSync(filename, "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
      fileName: filename,
    });
    module._compile(outputText, filename);
  };

  const { database } = require("../lib/community/db.ts");
  const { publishRecentPosts } = require("../lib/community/website-posts.ts");

  publishRecentPosts()
    .then(({ added }) => console.log(`Community starter posts published: ${added}`))
    .catch(error => {
      console.error("Community starter posts could not be published.", error?.code ?? error?.name ?? "UnknownError");
      process.exitCode = 1;
    })
    .finally(async () => {
      if (process.env.DATABASE_URL) await database().$disconnect();
    });
}

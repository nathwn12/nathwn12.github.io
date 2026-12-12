import path from "node:path";

export function routeFileFor(distDir, routePath) {
  if (typeof routePath !== "string" || !routePath.startsWith("/")) {
    throw new Error(
      `refusing to emit a route that is not an absolute path: ${String(routePath)}`,
    );
  }

  if (
    routePath.includes("%") ||
    routePath.includes("\\") ||
    routePath.split("/").includes("..")
  ) {
    throw new Error(`refusing to emit a route with an unsafe segment: ${routePath}`);
  }

  const root = path.resolve(distDir);
  const file = path.resolve(root, "." + routePath, "index.html");
  if (!file.startsWith(root + path.sep)) {
    throw new Error(`refusing to emit a route outside dist/: ${routePath}`);
  }
  return file;
}

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "dist");
const port = Number(process.env.PORT) || 4173;

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const securityHeaders = {
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function writeHead(response, statusCode, headers = {}) {
  response.writeHead(statusCode, { ...securityHeaders, ...headers });
}

function safeFilePath(pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const requested = decodedPath.replace(/^\/+/, "") || "index.html";
  const filePath = join(root, requested);
  const rootRelative = relative(root, filePath);
  if (rootRelative.startsWith("..") || isAbsolute(rootRelative)) return null;
  return filePath;
}

function sendText(response, statusCode, message) {
  writeHead(response, statusCode, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(message);
}

createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    writeHead(response, 405, {
      Allow: "GET, HEAD",
      "Content-Type": "text/plain; charset=utf-8",
    });
    response.end("Method not allowed");
    return;
  }

  if (!existsSync(root)) {
    sendText(response, 500, "Build output missing. Run npm run build first.");
    return;
  }

  let url;
  try {
    url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
  } catch {
    sendText(response, 400, "Bad request");
    return;
  }

  const filePath = safeFilePath(url.pathname);
  if (!filePath) {
    sendText(response, 403, "Forbidden");
    return;
  }

  let targetPath = filePath;
  let targetStats;
  try {
    targetStats = existsSync(targetPath) ? statSync(targetPath) : null;
  } catch {
    sendText(response, 404, "Not found");
    return;
  }

  if (!targetStats || targetStats.isDirectory()) {
    if (extname(targetPath)) {
      sendText(response, 404, "Not found");
      return;
    }
    targetPath = join(root, "index.html");
  }

  writeHead(response, 200, {
    "Cache-Control": extname(targetPath) === ".html" ? "no-store" : "public, max-age=31536000, immutable",
    "Content-Type": contentTypes[extname(targetPath)] ?? "application/octet-stream",
  });

  if (request.method === "HEAD") {
    response.end();
    return;
  }

  const stream = createReadStream(targetPath);
  stream.on("error", () => {
    if (!response.headersSent) {
      sendText(response, 500, "Unable to read file");
    } else {
      response.destroy();
    }
  });
  stream.pipe(response);
}).listen(port, "0.0.0.0", () => {
  console.log(`Prototype Forge serving dist on port ${port}`);
});

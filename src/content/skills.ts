// CV V19.5 Technical Skills: six groups. Every item below is CV-evidenced;
// no proficiency ratings or numeric levels are claimed.
export interface PackageInfo {
  name: string;
  slug: string;
  version: string;
  description: string;
}

export interface RepoGroup {
  fork: string;
  repo: string;
  label: string;
  packages: PackageInfo[];
}

export const repos: RepoGroup[] = [
  {
    fork: "community",
    repo: "community/ai",
    label: "AI & Agent Systems",
    packages: [
      { name: "AI agents", slug: "ai-agents", version: "-", description: "Agent systems" },
      { name: "Agentic workflows", slug: "agentic-workflows", version: "-", description: "Workflow design" },
      { name: "Tool and function calling", slug: "tool-calling", version: "-", description: "Tool invocation" },
      { name: "Model Context Protocol (MCP)", slug: "model-context-protocol", version: "-", description: "Tool-server protocol" },
      { name: "Ledger-driven stdio evals", slug: "ledger-evals", version: "-", description: "MCP surface evaluation" },
      { name: "Brief local-model use (Qwen, Gemma, DeepSeek via LM Studio, Ollama and llama.cpp)", slug: "local-models", version: "-", description: "Brief local-model use" },
      { name: "Agent reliability and safety gates", slug: "agent-safety", version: "-", description: "Consent-first setup, doctor gate, target-locked actions, deny-by-default clipboard, deterministic no-steal checks" },
      { name: "Computer use", slug: "computer-use", version: "-", description: "Desktop control" },
      { name: "CDP and Windows UI Automation", slug: "cdp-uia", version: "-", description: "Browser and desktop automation" },
      { name: "Spec-driven development", slug: "spec-driven-development", version: "-", description: "Plan-first builds" },
      { name: "GitHub Copilot (daily since 2023)", slug: "github-copilot", version: "-", description: "AI-assisted coding" },
    ],
  },
  {
    fork: "core",
    repo: "core/languages",
    label: "Languages",
    packages: [
      { name: "C#", slug: "csharp", version: "-", description: "Primary language" },
      { name: "TypeScript", slug: "typescript", version: "-", description: "Typed JavaScript" },
      { name: "Rust", slug: "rust", version: "-", description: "Native binaries" },
      { name: "SQL", slug: "sql", version: "-", description: "Relational queries" },
      { name: "Go", slug: "go", version: "-", description: "Routers and tooling" },
      { name: "Python", slug: "python", version: "-", description: "Scripting" },
      { name: "JavaScript", slug: "javascript", version: "-", description: "Client language" },
      { name: "Node.js", slug: "nodejs", version: "-", description: "Runtime" },
    ],
  },
  {
    fork: "core",
    repo: "core/backend",
    label: "Backend & APIs",
    packages: [
      { name: "ASP.NET Core", slug: "aspnet-core", version: "-", description: "Web framework" },
      { name: ".NET 8", slug: "dotnet-8", version: "-", description: "Runtime and SDK" },
      { name: "REST", slug: "rest", version: "-", description: "API design" },
      { name: "OpenAPI/Swagger", slug: "openapi", version: "-", description: "API documentation" },
      { name: "JSON", slug: "json", version: "-", description: "Wire format" },
      { name: "Microservices", slug: "microservices", version: "-", description: "Architecture pattern" },
      { name: "EF Core/Pomelo", slug: "ef-core-pomelo", version: "-", description: "ORM" },
      { name: "Dapper", slug: "dapper", version: "-", description: "Micro-ORM" },
      { name: "async/await", slug: "async-await", version: "-", description: "Asynchronous code" },
      { name: "API versioning", slug: "api-versioning", version: "-", description: "Contract evolution" },
      { name: "Uniteller · Usio (Akimbo) · Bloxcross (USDT)", slug: "payment-integrations", version: "-", description: "Third-party payment integrations" },
    ],
  },
  {
    fork: "extra",
    repo: "extra/data",
    label: "Data",
    packages: [
      { name: "MySQL", slug: "mysql", version: "-", description: "Relational database" },
      { name: "MariaDB", slug: "mariadb", version: "-", description: "MySQL-compatible database" },
      { name: "Redis", slug: "redis", version: "-", description: "Cache" },
      { name: "Query-plan reading", slug: "query-plans", version: "-", description: "Plan analysis" },
      { name: "Index tuning", slug: "index-tuning", version: "-", description: "Index design" },
      { name: "DbUp", slug: "dbup", version: "-", description: "Migrations" },
    ],
  },
  {
    fork: "extra",
    repo: "extra/cloud",
    label: "Cloud & Delivery",
    packages: [
      { name: "AWS S3", slug: "aws-s3", version: "-", description: "Object storage" },
      { name: "AWS CodeDeploy", slug: "aws-codedeploy", version: "-", description: "Deployments" },
      { name: "Docker", slug: "docker", version: "-", description: "Containerization" },
      { name: "GitHub Actions", slug: "github-actions", version: "-", description: "CI automation" },
      { name: "CI/CD", slug: "ci-cd", version: "-", description: "Delivery pipeline" },
      { name: "Linux", slug: "linux", version: "-", description: "Server platform" },
      { name: "GitHub Pages", slug: "github-pages", version: "-", description: "Static hosting" },
    ],
  },
  {
    fork: "extra",
    repo: "extra/security",
    label: "Security, Testing & Tooling",
    packages: [
      { name: "OAuth 2.0", slug: "oauth2", version: "-", description: "Authorization framework" },
      { name: "OpenID Connect", slug: "oidc", version: "-", description: "Identity layer" },
      { name: "JWT", slug: "jwt", version: "-", description: "Token authentication" },
      { name: "RBAC", slug: "rbac", version: "-", description: "Role-based access" },
      { name: "ABAC", slug: "abac", version: "-", description: "Attribute-based access" },
      { name: "Snyk", slug: "snyk", version: "-", description: "Dependency scanning" },
      { name: "TLS", slug: "tls", version: "-", description: "Transport security" },
      { name: "xUnit", slug: "xunit", version: "-", description: "Unit testing" },
      { name: "coverlet", slug: "coverlet", version: "-", description: "Coverage" },
      { name: "Property-based tests", slug: "property-tests", version: "-", description: "Property testing" },
      { name: "Git", slug: "git", version: "-", description: "Version control" },
      { name: "Code review", slug: "code-review", version: "-", description: "Peer review" },
      { name: "Win32/WebView2 desktop tooling", slug: "win32-webview2", version: "-", description: "Desktop tooling" },
      { name: "HMAC-signed machine-to-machine APIs", slug: "hmac-m2m", version: "-", description: "Signed M2M calls" },
    ],
  },
];

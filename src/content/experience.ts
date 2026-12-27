import { ExperienceSchema } from "../types/models";


export const employer = {
  role: "Backend Developer",
  company: "Xentra Infotech Solutions Inc.",
  shortName: "Xentra",
  location: "Remote",
  period: "March 2023 to May 2026",
};

// Site-only team-size figures are deliberately not published: the V19.5 CV
// carries no team size, so no number is stated here. The empty string keeps
// existing importers resolving while rendering nothing.
export const teamLine: string = "";

export const formerRoleLine =
  `Formerly a ${employer.role} at ${employer.company}`;

export interface ExperienceEntry {
  id: string;
  name: string;
  date: string;
  status: string;
  outcome: string;
  metric?: string;
  description: string;
  texture: string;
  highlights: string[];
  tech: string[];
}

export const experience: ExperienceEntry[] = [
  {
    id: "03",
    name: "Payments and platform services",
    date: "June 2024 – May 2026",
    status: "Backend Developer",
    outcome:
      "Cut worst-case payment latency from about 60 seconds (timeout) to under one second.",
    description:
      "On the high-traffic payment service, migrated AWS-hosted .NET services from MySql.Data to MySqlConnector and added composite indexes; worst-case query time fell from about 60 seconds to under one second.",
    texture:
      "Scope: payments, wallets, referrals, and third-party payment/KYC integrations. Query plans showed N+1 round-trips and missing composite indexes on the high-traffic payment service; the queries were removed, composite indexes added, MySql.Data migrated to MySqlConnector, and the change verified with xUnit regression tests and before/after latency checks. Integrated Uniteller Online Remit (profile/KYC verification; send-money credit/compliance limits and preview via DB-configured endpoints), Usio/Akimbo card APIs (OAuth login, Bearer-forwarded card APIs, idempotent transaction and card-status webhooks with DB upserts) and Bloxcross (USDT-only HMAC-signed M2M: conversion estimates, deposits, DIDA inbound wallets, portfolio and webhooks). JWT, OAuth 2.0 and OpenID Connect with RBAC/ABAC guard payment services and admin tooling; production services stayed free of high or critical Snyk findings. EF Core/Pomelo ran on MariaDB/MySQL with DbUp migrations, Docker, AWS CodeDeploy/S3, versioned OpenAPI, xUnit with coverlet coverage and property-based tests, and GitHub Copilot used daily since 2023 for implementation and tests.",
    highlights: [
      "JWT, OAuth 2.0 and OpenID Connect authentication with RBAC/ABAC authorization for payment services and admin tooling; production services kept free of high or critical Snyk findings.",
      "Uniteller Online Remit API integrated — profile/KYC information verification, beneficiary and send-money flows with credit/compliance limits and preview, via DB-configured third-party endpoints.",
      "Usio (Akimbo) card platform integrated — OAuth login, Bearer-forwarded account/card APIs, and idempotent transaction and card-status webhooks with DB upserts.",
      "Bloxcross crypto exchange integrated (USDT only) — HMAC-signed M2M API: USDT/USD conversion estimates, deposits, DIDA inbound wallets, portfolio and webhook handling.",
      "EF Core/Pomelo on MariaDB/MySQL, DbUp migrations, Docker, AWS CodeDeploy/S3, versioned OpenAPI; xUnit endpoint tests with coverlet coverage and property-based tests; GitHub Copilot used daily for implementation and tests.",
    ],
    tech: ["C#", "MySqlConnector", "EF Core", "Pomelo", "MariaDB", "MySQL", "DbUp", "Docker", "AWS CodeDeploy", "AWS S3", "OpenAPI", "AWS", "JWT", "OAuth 2.0", "OpenID Connect", "RBAC", "ABAC", "Snyk", "xUnit", "coverlet"],
  },
  {
    id: "02",
    name: "Payments and cash-management endpoints",
    date: "June 2023 – May 2024",
    status: "Junior Backend Developer",
    outcome: "Cut read latency by over 40% with EF Core, Dapper, and Redis.",
    metric: "over 40%",
    description:
      "Built ASP.NET Core payment/cash-management endpoints with EF Core and Dapper data access and Redis caching, cutting read latency by over 40%.",
    texture:
      "Removed N+1 queries and added indexes on the reporting endpoints, so repeated database round trips came off the read path; xUnit tests covered the change. Documented endpoints with Swagger/OpenAPI and carried API versioning through active contract changes.",
    highlights: [
      "Cut read latency by over 40% — ASP.NET Core payment/cash-management endpoints with EF Core, Dapper and a Redis cache.",
      "Removed N+1 queries and added indexes; wrote xUnit tests for the endpoints.",
      "Documented endpoints with Swagger/OpenAPI and carried API versioning through active contract changes.",
    ],
    tech: ["ASP.NET Core", "EF Core", "Dapper", "Redis", "SQL", "xUnit", "Swagger/OpenAPI", "API versioning"],
  },
  {
    id: "01",
    name: "Scoped ASP.NET Core and MySQL fixes",
    date: "March 2023 – May 2023",
    status: "Backend Developer Intern",
    outcome: "Scoped ASP.NET Core controller and service fixes under senior review.",
    description:
      "Worked from existing controllers and services to isolate defects in assigned modules, with endpoint tests and MySQL query debugging under senior review.",
    texture:
      "Worked from existing controllers and services rather than a greenfield scaffold: isolate the defect, write the endpoint test, then carry the change through the team’s review workflow.",
    highlights: [
      "Scoped ASP.NET Core controller and service fixes with endpoint tests.",
      "MySQL query debugging under senior review, carried through the team’s Git and code-review workflow.",
    ],
    tech: ["ASP.NET Core", "MySQL", "Endpoint tests", "Git"],
  },
];

// Deliberately empty: the V19.5 CV publishes no commit-scan provenance, and
// site-only figures (commits/repositories/scanned) are not rendered as fact.
// The empty string keeps existing importers resolving while rendering nothing.
export const provenance: string = "";

const SHORT_MONTHS: Record<string, string> = {
  january: "JAN", february: "FEB", march: "MAR", april: "APR",
  may: "MAY", june: "JUN", july: "JUL", august: "AUG",
  september: "SEP", october: "OCT", november: "NOV", december: "DEC",
};

export function spineDate(date: string): string {
  return date
    .split(" – ")
    .map((part) => {
      const [month, year] = part.trim().split(" ");
      return `${SHORT_MONTHS[month!.toLowerCase()] ?? month} ${year}`;
    })
    .join(" – ");
}

export const tenureSpan = employer.period.replace(" to ", " – ");

const experienceProjection = experience.map((entry) => ({
  id: entry.id,
  role: employer.role,
  company: employer.company,
  period: employer.period,
  location: employer.location,
  description: entry.description,
  tech: entry.tech,
  highlight: false,
}));

const experienceValidation = ExperienceSchema.array().safeParse(
  experienceProjection,
);
if (!experienceValidation.success) {
  throw new Error(
    "content/experience.ts: Experience data failed schema validation: " +
      experienceValidation.error.issues.map((issue) => issue.message).join(
        "; ",
      ),
  );
}

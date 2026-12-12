import { ExperienceSchema } from "../types/models";


export const employer = {
  role: "Backend Developer",
  company: "Xentra Infotech Solutions Inc.",
  shortName: "Xentra",
  location: "Remote",
  period: "March 2023 to May 2026",
};

export const teamLine =
  "Team of eleven: 3 frontend, 3 backend, 1 lead, 1 project manager, 1 business analyst, 2 QA.";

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
      "Reduced worst-case payment-query time from about 60 seconds to under one second.",
    metric: "98%",
    description:
      "Migrated AWS-hosted services from MySql.Data to MySqlConnector and tuned indexes; worst-case query time fell from about 60 seconds to under one second.",
    texture:
      "Payment traffic ran through hardened queues and background jobs. Schema migrations were applied against live tables, and CI gates held the provider change to a measured before and after rather than a leap of faith.",
    highlights: [
      "Implemented JWT, OAuth 2.0, and OpenID Connect authentication with RBAC/ABAC authorization across payment services and admin tooling.",
      "Kept production-bound services free of high or critical Snyk findings through dependency scanning and code review.",
    ],
    tech: ["C#", "MySqlConnector", "AWS", "JWT", "OAuth 2.0", "OpenID Connect", "RBAC", "ABAC", "Snyk"],
  },
  {
    id: "02",
    name: "Payments and cash-management endpoints",
    date: "June 2023 – May 2024",
    status: "Junior Backend Developer",
    outcome: "Cut read latency by over 40% with EF Core, Dapper, and Redis.",
    metric: "over 40%",
    description:
      "Built ASP.NET Core endpoints for payments and cash management with EF Core and Dapper data access and Redis caching.",
    texture:
      "Reporting endpoints shed their repeated database round trips behind tuned indexes and a cache that could be invalidated with confidence. API versioning carried active contract changes through documented routes.",
    highlights: [
      "Removed N+1 queries and added missing indexes on reporting endpoints, cutting repeated database round trips.",
      "Documented endpoints with Swagger/OpenAPI and carried API versioning through active contract changes.",
    ],
    tech: ["ASP.NET Core", "EF Core", "SQL", "Swagger/OpenAPI", "API versioning"],
  },
  {
    id: "01",
    name: "Scoped ASP.NET Core and MySQL fixes",
    date: "March 2023 – June 2023",
    status: "Backend Developer Intern",
    outcome: "Completed a four-month final-year software-development internship.",
    description:
      "Worked from existing controllers, services, and SQL to isolate defects in assigned modules.",
    texture:
      "Worked from existing controllers and services rather than a greenfield scaffold: isolate the defect, write the endpoint test, then carry the change through the team’s review workflow.",
    highlights: [
      "Prepared small ASP.NET Core and MySQL fixes with endpoint tests.",
      "Carried changes through the team’s Git and code-review workflow.",
    ],
    tech: ["ASP.NET Core", "MySQL", "Endpoint tests", "Git"],
  },
];

export const provenance =
  "1,182 commits across 17 repositories from 2023 to 2026; 21 scanned repositories.";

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

export const tenureEnd = employer.period.split(" to ")[1] ?? employer.period;

export const tenureSpan = employer.period.replace(" to ", " – ");

export const latestRecordDate = experience[0]?.date ?? "";

export const experienceLede =
  "Three roles, with the work attached to the period it belongs to.";

export const experienceMarginalia = "Every figure traced to the delivered record";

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

import { CertificationSchema, type Certification } from "../types/models";


export const credentials: Certification[] = [
  {
    title: "Google IT Automation with Python",
    issuer: "Coursera",
    date: "Jan 2023",
    id: "RFS2G5ZT9GPK",
    url: "https://www.coursera.org/share/3ca99757aef54a931fa0ffdafd7e6a04",
  },
  {
    title: "Google IT Support",
    issuer: "Coursera",
    date: "Nov 2022",
    id: "NEBB575RT5LU",
    url: "https://www.coursera.org/share/0ed5c57a2de3e858c4629cc9f209b99f",
  },
  {
    title: "API Security Fundamentals",
    issuer: "APIsec University",
    date: "Aug 2023",
    id: "FA69CEB39205E003",
    url: "https://www.credly.com/badges/66cf7672-0ef2-4f94-8e17-b3bc6263b364/public_url",
  },
  {
    title: "OWASP API Security Top 10",
    issuer: "APIsec University",
    date: "Aug 2023",
    id: "FC46A72A0806A19E",
    url: "https://www.credly.com/badges/8aeb5515-665f-4c0a-bfe6-640c314f1311/public_url",
  },
];

const certificationValidation = CertificationSchema.array().safeParse(
  credentials,
);
if (!certificationValidation.success) {
  throw new Error(
    "content/credentials.ts: Certification data failed schema validation: " +
      certificationValidation.error.issues.map((issue) => issue.message).join(
        "; ",
      ),
  );
}

import { z } from "zod";


export const ExperienceSchema = z.object({
  id: z.string(),
  role: z.string(),
  company: z.string(),
  period: z.string(),
  location: z.string().optional(),
  description: z.string(),
  tech: z.array(z.string()),
  highlight: z.boolean(),
});
export type Experience = z.infer<typeof ExperienceSchema>;

export const SkillCategorySchema = z.object({
  category: z.string(),
  skills: z.array(
    z.object({
      name: z.string(),
      level: z.number().min(0).max(100),
    }),
  ),
});

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  tech: z.array(z.string()),
  status: z.enum(["PRODUCTION", "SHIPPED"]),
  color: z.string().regex(/^#[0-9a-fA-F]{3,8}$/).optional(),
  url: z.string().url().optional(),
  stats: z.array(
    z.object({
      label: z.string(),
      value: z.string(),
      color: z.string().regex(/^#[0-9a-fA-F]{3,8}$/).optional(),
    })
  ),
});
export type Project = z.infer<typeof ProjectSchema>;

export const CertificationSchema = z.object({
  title: z.string(),
  issuer: z.string(),
  date: z.string().optional(),
  id: z.string().min(1),
  url: z.string().url(),
});
export type Certification = z.infer<typeof CertificationSchema>;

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

export const SkillSchema = z.object({
  name: z.string(),
  level: z.number().min(0).max(100),
});
export type Skill = z.infer<typeof SkillSchema>;

export const SkillCategorySchema = z.object({
  category: z.string(),
  skills: z.array(SkillSchema),
});
export type SkillCategory = z.infer<typeof SkillCategorySchema>;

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

export const EducationItemSchema = z.object({
  year: z.string(),
  label: z.string(),
  school: z.string(),
  desc: z.string(),
  dotColor: z.string().regex(/^#[0-9a-fA-F]{3,8}$/),
  textColor: z.string(),
});
export type EducationItem = z.infer<typeof EducationItemSchema>;

export const CertificationSchema = z.object({
  title: z.string(),
  issuer: z.string(),
  date: z.string().optional(),
  id: z.string().min(1),
  url: z.string().url(),
});
export type Certification = z.infer<typeof CertificationSchema>;


export type ExperienceId = string & { readonly __brand: "Experience" };

export type SkillLevel = number & { readonly __brand: "SkillLevel" };


export function isExperience(data: unknown): data is Experience {
  return ExperienceSchema.safeParse(data).success;
}

export function isProject(data: unknown): data is Project {
  return ProjectSchema.safeParse(data).success;
}

export function isSkillCategory(data: unknown): data is SkillCategory {
  return SkillCategorySchema.safeParse(data).success;
}


export function parseSkillLevel(input: string): Skill | null {
  const result = SkillSchema.safeParse({
    name: "Unknown",
    level: parseInt(input, 10),
  });
  return result.success ? result.data : null;
}


export function optionalWith<T>(schema: z.ZodType<T>) {
  return schema.optional().or(z.literal(""));
}

export const DateSchema = z.string().transform((s) => new Date(s));

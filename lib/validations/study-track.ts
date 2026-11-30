import { z } from "zod";

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a 6-digit hex code (e.g. #10B981)");

export const createStudyTrackSchema = z.object({
  name: z.string().trim().min(1, "Track name is required").max(80),
  color: hexColorSchema.default("#10B981"),
  order: z.number().int().min(0).max(10000).optional(),
});

export const updateStudyTrackSchema = z
  .object({
    name: z.string().trim().min(1, "Track name cannot be empty").max(80).optional(),
    color: hexColorSchema.optional(),
    order: z.number().int().min(0).max(10000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateStudyTrackInput = z.infer<typeof createStudyTrackSchema>;
export type UpdateStudyTrackInput = z.infer<typeof updateStudyTrackSchema>;

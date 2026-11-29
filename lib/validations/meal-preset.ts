import { z } from "zod";

export const createMealPresetSchema = z.object({
  name: z.string().trim().min(1, "Preset name is required").max(120),
  calories: z.number().min(0).max(10000),
  protein: z.number().min(0).max(1000),
});

export const updateMealPresetSchema = createMealPresetSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateMealPresetInput = z.infer<typeof createMealPresetSchema>;
export type UpdateMealPresetInput = z.infer<typeof updateMealPresetSchema>;

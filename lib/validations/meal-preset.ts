import { z } from "zod";
import { mealTagSchema } from "./daily-log";

function optionalMacroNumber(max: number) {
  return z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return null;
      const num = Number(val);
      return Number.isNaN(num) ? null : num;
    },
    z.number().min(0).max(max).nullable()
  );
}

export const createMealPresetSchema = z.object({
  name: z.string().trim().min(1, "Preset name is required").max(120),
  calories: optionalMacroNumber(10000).default(null),
  protein: optionalMacroNumber(1000).default(null),
  tag: mealTagSchema.nullable().optional().default(null),
});

export const updateMealPresetSchema = createMealPresetSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateMealPresetInput = z.infer<typeof createMealPresetSchema>;
export type UpdateMealPresetInput = z.infer<typeof updateMealPresetSchema>;

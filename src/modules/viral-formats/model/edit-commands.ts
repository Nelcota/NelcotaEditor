import { z } from "zod";
import { MAX_EDIT_TITLE_LENGTH } from "#/modules/viral-formats/model/presenter-plan";

export const editTitleSchema = z
    .string()
    .trim()
    .min(1, "Digite um nome.")
    // Counted in code points, like the database's char_length CHECK, so emojis count as one.
    .refine((title) => Array.from(title).length <= MAX_EDIT_TITLE_LENGTH, {
        message: `O nome pode ter até ${MAX_EDIT_TITLE_LENGTH} caracteres.`,
    });

export const renameEditFormSchema = z.object({ title: editTitleSchema });

export const renameEditInputSchema = z.object({ editId: z.uuid(), title: editTitleSchema });

export const deleteEditInputSchema = z.object({ editId: z.uuid() });

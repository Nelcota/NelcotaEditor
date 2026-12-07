import { z } from "zod";

/** The longest format id is far shorter; the cap only keeps junk out of the URL state. */
const MAX_FORMAT_ID_LENGTH = 40;

/** The format on show in Formatos Virais; an unknown or missing id shows the first format. */
export const formatsSearchSchema = z.object({
    format: z.string().trim().max(MAX_FORMAT_ID_LENGTH).optional().catch(undefined),
});

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { editorAccessMiddleware } from "#/modules/billing/server/editor-access-middleware";
import {
    editAssetUploadSchema,
    MAX_EDIT_ASSET_MEGABYTES,
} from "#/modules/viral-formats/model/edit-format-asset";
import type { EditAssetUpload } from "#/modules/viral-formats/model/edit-format-asset";
import { uploadFormatAsset } from "#/modules/viral-formats/server/edit-format-assets.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const formDataSchema = z.instanceof(FormData);

function validateEditAssetUpload(form: FormData): EditAssetUpload {
    const result = formDataSchema
        .transform((value) => ({
            format: value.get("format"),
            file: value.get("file"),
        }))
        .pipe(editAssetUploadSchema)
        .safeParse(form);

    if (result.success === false) {
        throw new UserFacingError(`Escolha um arquivo de até ${MAX_EDIT_ASSET_MEGABYTES} MB.`);
    }

    return result.data;
}

export const uploadMyEditAsset = createServerFn({ method: "POST" })
    .middleware([editorAccessMiddleware])
    .validator(validateEditAssetUpload)
    .handler(async ({ context, data }): Promise<void> => uploadFormatAsset(context.user.id, data));

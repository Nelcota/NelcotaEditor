import PaperclipIcon from "~icons/lucide/paperclip";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { uploadEditAssetFile } from "#/modules/viral-formats/client/upload-edit-asset-file";
import {
    EDIT_ASSET_ACCEPT,
    MAX_EDIT_ASSET_AUDIO_SECONDS,
    MAX_EDIT_ASSET_MEGABYTES,
    MAX_EDIT_ASSETS,
} from "#/modules/viral-formats/model/edit-format-asset";
import type { EditFormatAsset } from "#/modules/viral-formats/model/edit-format-asset";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import { buttonVariants } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { FormAlert } from "#/shared/ui/form-alert";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const STATUS_LABELS = {
    pending: "Preparando",
    ready: "Disponível para o seu editor",
    failed: "Não foi possível processar",
};

interface SessionFormatAssetsProps {
    assets: ReadonlyArray<EditFormatAsset>;
    format: EditFormat;
    onUploadingChange: (isUploading: boolean) => void;
}

export function SessionFormatAssets(props: SessionFormatAssetsProps): ReactNode {
    const { assets, format, onUploadingChange } = props;
    const queryClient = useQueryClient();
    const assetCount = assets.filter((asset) => asset.status !== "failed").length;
    const upload = useMutation({
        mutationFn: (file: File) => uploadEditAssetFile(file, format),
        onMutate: () => onUploadingChange(true),
        onSuccess: () => invalidateEditSessionQueries(queryClient),
        onSettled: () => onUploadingChange(false),
    });

    return (
        <div
            className="grid min-w-0 grid-cols-1 gap-2 border-t border-border pt-4"
            aria-busy={upload.isPending}
        >
            <h3 className="text-sm font-semibold">Arquivos de contexto</h3>
            <p id="format-asset-hint" className="text-xs text-muted-foreground">
                Até {MAX_EDIT_ASSET_MEGABYTES} MB por arquivo. Envie áudios de até{" "}
                {MAX_EDIT_ASSET_AUDIO_SECONDS / 60} minutos ou imagens e vídeos para inserir na
                edição.
            </p>
            <div className="group relative max-w-full justify-self-start rounded-xl has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-ring forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-offset-2 forced-colors:has-[input:focus-visible]:outline-[CanvasText]">
                <label
                    htmlFor="format-asset"
                    className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "h-auto min-h-11 max-w-full flex-wrap py-2 text-center whitespace-normal group-has-[input:enabled:hover]:bg-accent group-has-[input:disabled]:text-muted-foreground @max-3xs/actions:has-[>svg]:px-1",
                    )}
                >
                    <PaperclipIcon aria-hidden="true" />
                    <span>Anexar arquivo</span>
                </label>
                <input
                    id="format-asset"
                    type="file"
                    accept={EDIT_ASSET_ACCEPT}
                    aria-describedby="format-asset-hint"
                    disabled={upload.isPending || assetCount >= MAX_EDIT_ASSETS}
                    className="absolute inset-0 size-full opacity-0"
                    onChange={(event) => {
                        const input = event.currentTarget;
                        const file = input.files?.item(0) ?? null;
                        input.value = "";

                        if (file !== null) {
                            upload.mutate(file);
                        }
                    }}
                />
            </div>
            {upload.isPending && (
                <p role="status" className="text-xs text-muted-foreground">
                    Enviando arquivo…
                </p>
            )}
            {upload.isError && (
                <FormAlert
                    message={toErrorMessage(
                        upload.error,
                        "Não foi possível enviar o arquivo. Tente de novo.",
                    )}
                />
            )}
            {assetCount >= MAX_EDIT_ASSETS && (
                <p role="status" className="text-xs text-muted-foreground">
                    Limite de {MAX_EDIT_ASSETS} arquivos neste formato.
                </p>
            )}
            {assets.length > 0 && (
                <ul
                    aria-label="Arquivos de contexto enviados"
                    aria-live="polite"
                    className="grid gap-2 text-sm"
                >
                    {assets.map(({ id, name, status }) => (
                        <li key={id} className="grid gap-1 [overflow-wrap:anywhere]">
                            <span>{name}</span>
                            <span className="text-xs text-muted-foreground">
                                {STATUS_LABELS[status]}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

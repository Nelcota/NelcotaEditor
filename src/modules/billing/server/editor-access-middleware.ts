import { createMiddleware } from "@tanstack/react-start";
import { authMiddleware } from "#/modules/auth/server/auth-middleware";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

export const editorAccessMiddleware = createMiddleware({ type: "function" })
    .middleware([authMiddleware])
    .server(async ({ context, next }) => {
        if ((await hasEditorAccess(context.user.id)) === false) {
            throw new UserFacingError(
                "Seu acesso ao Editor Oculto está inativo. Entre com o e-mail da compra ou fale com o suporte.",
            );
        }

        return await next();
    });

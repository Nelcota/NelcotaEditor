import { createMiddleware } from "@tanstack/react-start";
import { authMiddleware } from "#/modules/auth/server/auth-middleware";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

export const editorAccessMiddleware = createMiddleware({ type: "function" })
    .middleware([authMiddleware])
    .server(async ({ context, next }) => {
        if ((await hasEditorAccess(context.user.id)) === false) {
            if (context.user.isEmailVerified === false) {
                throw new UserFacingError(
                    "Se você já comprou ou recebeu um convite, confirme seu email em Conta.",
                );
            }

            throw new UserFacingError(
                "Seu acesso ao Editor Oculto está inativo. Entre com o e-mail verificado da compra ou do teste.",
            );
        }

        return await next();
    });

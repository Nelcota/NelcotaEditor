import MenuIcon from "~icons/lucide/menu";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { AccountMenuContent } from "#/modules/auth/ui/components/account-menu-content";
import { AvatarDialog } from "#/modules/auth/ui/components/avatar-dialog";
import { toAvatar } from "#/modules/auth/model/avatar";
import { UserAvatar } from "#/shared/ui/user-avatar";
import { DropdownMenu, DropdownMenuTrigger } from "#/shared/ui/dropdown-menu";
import { cn } from "#/shared/ui/cn";

const appRoute = getRouteApi("/_app");

/**
 * Who is signed in, at the foot of the sidebar: photo, name and the menu glyph of a menu that
 * opens Conta, the photo and the way out.
 */
interface AccountMenuButtonProps {
    compact?: boolean;
    isCurrent: boolean;
}

export function AccountMenuButton({
    compact = false,
    isCurrent,
}: AccountMenuButtonProps): ReactNode {
    const routeContext = appRoute.useRouteContext();
    const user = routeContext.user;
    const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    aria-label={`${user.name}, menu da conta`}
                    data-section-active={isCurrent}
                    className={cn(
                        "flex w-full items-center gap-2 rounded-xl text-start outline-none transition-[background-color,scale] hover:bg-foreground/5 focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 data-[state=open]:bg-foreground/5 data-[section-active=true]:bg-primary/12 data-[section-active=true]:text-primary-ink",
                        compact === false && "h-12 ps-2 pe-3",
                        compact === true && "size-11 justify-center",
                    )}
                >
                    <UserAvatar
                        name={user.name}
                        avatar={toAvatar(user.image)}
                        className="size-7.5"
                    />
                    {compact === false && (
                        <>
                            <span
                                title={user.name}
                                className="min-w-0 flex-1 truncate text-sm font-semibold"
                            >
                                {user.name}
                            </span>
                            <MenuIcon
                                aria-hidden="true"
                                className="size-5.5 text-muted-foreground"
                            />
                        </>
                    )}
                </DropdownMenuTrigger>
                <AccountMenuContent
                    side="top"
                    align="start"
                    className="w-64"
                    hasAccountLink
                    onChangePhoto={() => setIsPhotoDialogOpen(true)}
                />
            </DropdownMenu>
            <AvatarDialog isOpen={isPhotoDialogOpen} onOpenChange={setIsPhotoDialogOpen} />
        </>
    );
}

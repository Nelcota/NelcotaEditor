import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cn } from "#/shared/ui/cn";
import { BrandLogo } from "#/shared/ui/brand-logo";
import { textLinkClass } from "#/shared/ui/button";
import { FormatPosterStrip } from "#/modules/auth/ui/components/format-poster-strip";

interface AuthEntryLayoutProps {
    title: string;
    /** One line under the title, for screens that need to say what happens next. */
    description?: string;
    accountLink?: {
        text: string;
        label: string;
        to: "/sign-in" | "/sign-up" | "/forgot-password";
    };
    /** The row of format covers above the card, on the screens a visitor meets first. */
    hasFormatStrip?: boolean;
    /** Off on the contact page itself, which is where the link leads. */
    hasSupportLink?: boolean;
    children: ReactNode;
}

/**
 * The frame of every way into the app (sign in, sign up, password reset, email confirmation,
 * Claude's consent and the contact form for people who cannot sign in): one
 * centred column with the logo, the card holding the title and the form, and the way to support.
 */
export function AuthEntryLayout({
    title,
    description,
    accountLink,
    hasFormatStrip = false,
    hasSupportLink = true,
    children,
}: AuthEntryLayoutProps): ReactNode {
    const layout = useRef<HTMLElement>(null);

    useEffect(() => {
        const entry = layout.current;
        const viewport = window.visualViewport ?? null;

        if (entry === null || viewport === null) {
            return undefined;
        }

        const updateKeyboardInset = (): void => {
            if (viewport.scale !== 1) {
                entry.style.removeProperty("--auth-keyboard-inset");
                return;
            }

            const inset = Math.max(0, window.innerHeight - viewport.height);
            entry.style.setProperty("--auth-keyboard-inset", `${inset}px`);
        };

        updateKeyboardInset();
        viewport.addEventListener("resize", updateKeyboardInset);
        return () => viewport.removeEventListener("resize", updateKeyboardInset);
    }, []);

    return (
        <main
            ref={layout}
            className="auth-entry grid min-h-dvh grid-cols-1 wrap-anywhere items-start justify-items-center bg-frame px-3 py-6 sm:px-6 text-foreground sm:items-center sm:py-10"
        >
            <div className="grid w-full min-w-0 max-w-md grid-cols-1 justify-items-center gap-6 sm:gap-8">
                <header className="min-w-0">
                    <BrandLogo className="max-w-full flex-wrap justify-center gap-3 text-center whitespace-normal sm:text-2xl" />
                </header>
                {hasFormatStrip === true && <FormatPosterStrip />}
                <section
                    aria-labelledby="auth-entry-title"
                    className="@container/auth grid w-full min-w-0 grid-cols-1 gap-6 rounded-2xl border border-card-border bg-card px-3 py-4 sm:p-6"
                >
                    <div className="grid gap-3 text-center">
                        <h1
                            id="auth-entry-title"
                            className="text-center text-title @max-3xs/auth:text-xl font-extrabold tracking-title text-balance"
                        >
                            {title}
                        </h1>
                        {description !== undefined && (
                            <p className="text-pretty text-muted-foreground">{description}</p>
                        )}
                    </div>
                    {children}
                    {accountLink !== undefined && (
                        <p className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 text-muted-foreground">
                            {accountLink.text}
                            <Link to={accountLink.to} className={textLinkClass}>
                                {accountLink.label}
                            </Link>
                        </p>
                    )}
                </section>
                {hasSupportLink === true && (
                    <footer>
                        <Link to="/contact" className={cn(textLinkClass, "text-sm")}>
                            Fale com o suporte
                        </Link>
                    </footer>
                )}
            </div>
        </main>
    );
}

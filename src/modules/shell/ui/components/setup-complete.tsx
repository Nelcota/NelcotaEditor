import ArrowRightIcon from "~icons/lucide/arrow-right";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "#/shared/ui/button";
import { BRAND_MASCOT_INDEX, Mascot } from "#/shared/ui/mascot";

export function SetupComplete(): ReactNode {
    return (
        <section
            aria-labelledby="setup-complete-heading"
            className="grid justify-items-start gap-5 rounded-2xl border border-card-border bg-card p-6 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-98 motion-safe:duration-200 motion-safe:ease-out sm:p-8"
        >
            <Mascot index={BRAND_MASCOT_INDEX} className="size-16" />
            <div className="grid gap-2">
                <h2
                    id="setup-complete-heading"
                    className="text-title font-extrabold tracking-tight"
                >
                    Tudo pronto para editar
                </h2>
                <p className="text-muted-foreground">
                    Escolha um formato e mande seu primeiro vídeo.
                </p>
            </div>
            <Button asChild size="lg">
                <Link to="/formats">
                    Escolher um formato
                    <ArrowRightIcon aria-hidden="true" />
                </Link>
            </Button>
        </section>
    );
}

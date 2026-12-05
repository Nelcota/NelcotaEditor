import type { ReactNode } from "react";
import { formatCount } from "#/modules/admin/model/admin-format";
import type { EditorActivationOverview } from "#/modules/admin/model/admin-views";

const PERCENT = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const SECONDS = new Intl.NumberFormat("pt-BR", {
    style: "unit",
    unit: "second",
    unitDisplay: "short",
});
const MINUTES = new Intl.NumberFormat("pt-BR", {
    style: "unit",
    unit: "minute",
    unitDisplay: "short",
});
const HOURS = new Intl.NumberFormat("pt-BR", {
    style: "unit",
    unit: "hour",
    unitDisplay: "short",
    maximumFractionDigits: 1,
});

function formatTime(milliseconds: number | null): string {
    if (milliseconds === null) {
        return "Sem dados";
    }

    if (milliseconds < 60_000) {
        return SECONDS.format(Math.round(milliseconds / 1_000));
    }

    if (milliseconds < 3_600_000) {
        return MINUTES.format(Math.round(milliseconds / 60_000));
    }

    return HOURS.format(milliseconds / 3_600_000);
}

export function EditorActivationPanel({
    overview,
}: {
    overview: EditorActivationOverview;
}): ReactNode {
    const { signups, connected, uploaded, ready, downloaded, medianTimings, cohortDays } = overview;
    const counts = [
        { label: "Conectaram o Claude", value: connected },
        { label: "Enviaram um vídeo", value: uploaded },
        { label: "Tiveram uma edição pronta", value: ready },
        { label: "Iniciaram um download", value: downloaded },
    ];
    const timings = [
        {
            label: "Até o Claude receber o pedido, só lotes",
            value: medianTimings.handoffWaitMs,
        },
        {
            label: "Na fila, com tentativas que falharam",
            value: medianTimings.queueWaitMs,
        },
        {
            label: "Renderização que deu certo",
            value: medianTimings.renderDurationMs,
        },
    ];

    return (
        <section
            aria-labelledby="editor-activation"
            className="grid gap-4 rounded-2xl border bg-card p-4 sm:p-5"
        >
            <div className="grid gap-1">
                <h2 id="editor-activation" className="text-lg font-semibold">
                    Primeira edição no Editor Oculto
                </h2>
                <p className="text-sm text-muted-foreground">
                    Cadastros dos últimos {cohortDays} dias que já completaram 24 horas de
                    acompanhamento.
                </p>
            </div>
            {signups === 0 && (
                <p className="text-sm text-muted-foreground">
                    Nenhum cadastro completou 24 horas de acompanhamento.
                </p>
            )}
            {signups > 0 && (
                <>
                    <p className="text-sm">
                        <strong className="text-xl tabular-nums">
                            {PERCENT.format(downloaded / signups)}
                        </strong>{" "}
                        iniciaram o primeiro download em até 24 horas ({formatCount(downloaded)} de{" "}
                        {formatCount(signups)}).
                    </p>
                    <dl className="grid gap-2 @2xl:grid-cols-2">
                        {counts.map(({ label, value }) => (
                            <div
                                key={label}
                                className="flex items-baseline justify-between gap-4 border-t py-2 text-sm"
                            >
                                <dt>{label}</dt>
                                <dd className="font-semibold tabular-nums">{formatCount(value)}</dd>
                            </div>
                        ))}
                    </dl>
                    <div className="grid gap-2">
                        <h3 className="text-sm font-semibold">
                            Tempos medianos da primeira edição pronta
                        </h3>
                        <dl className="grid gap-2 @2xl:grid-cols-3">
                            {timings.map(({ label, value }) => (
                                <div key={label} className="grid gap-1 text-sm">
                                    <dt className="text-muted-foreground">{label}</dt>
                                    <dd className="font-semibold tabular-nums">
                                        {formatTime(value)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </>
            )}
        </section>
    );
}

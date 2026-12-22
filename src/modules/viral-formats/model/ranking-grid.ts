import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { FRAME_WIDTH, buildAssOverlay, toAssTime } from "#/modules/viral-formats/model/ass-overlay";
import { toPresenterCaptions } from "#/modules/viral-formats/model/presenter-captions";
import { measureCutSeconds } from "#/modules/viral-formats/model/presenter-plan";
import type { EditVisualAsset } from "#/modules/viral-formats/model/presenter-plan";
import type { RankingPlan } from "#/modules/viral-formats/model/ranking-plan";

const CENTRE = FRAME_WIDTH / 2;
const COLUMNS = 5;
const COLUMN_WIDTH = 176;
const ROW_HEIGHT = 206;
const TOP = 282;
const SLOT_OFFSET = 102;
const SLOT_SIZE = 118;
const CARD_SIZE = 284;
const CAPTION_WORDS = 3;
const SLOT_TEXT_WIDTH = 150;
const SLOT_FONT_SIZE = 32;
const BADGE_PATH =
    "m 9 0 l 55 0 b 61 0 64 3 64 9 l 64 55 b 64 61 61 64 55 64 l 9 64 b 3 64 0 61 0 55 l 0 9 b 0 3 3 0 9 0";
const CARD_Y = 1090;
const CAPTION_Y = 1280;
const TOPIC_Y = 1420;
const MAX_SLOT_CHARACTERS = 9;
const POP = "\\fscx75\\fscy75\\t(0,66,\\fscx108\\fscy108)\\t(66,120,\\fscx100\\fscy100)";
const THEMES = {
    ranking: { badge: "04FEFE", headline: "3,12" },
    "ranking-v2": { badge: "FFFFFF", headline: "1,5" },
};
type GridItem = RankingPlan["items"][number];
type Point = { x: number; y: number };

function gridStyles(style: keyof typeof THEMES): Array<string> {
    const theme = THEMES[style];
    return [
        `Style: Badge,Inter,46,&H00${theme.badge},&H00${theme.badge},&H00111111,&H00111111,-1,0,0,0,100,100,0,0,1,3,1,5,0,0,0,1`,
        "Style: Rank,Inter,50,&H00111111,&H00111111,&H00111111,&H00111111,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1",
        "Style: Slot,Inter,32,&H00FFFFFF,&H00FFFFFF,&H00181818,&H00181818,-1,0,0,0,100,100,0,0,3,8,0,5,0,0,0,1",
        "Style: Card,Inter,52,&H00111111,&H00111111,&H00FFFFFF,&H00111111,-1,0,0,0,100,100,0,0,3,16,2,5,160,160,0,1",
        "Style: Caption,Inter,48,&H00FFFFFF,&H00FFFFFF,&H00111111,&H00111111,-1,0,0,0,100,100,0,0,1,4,0,5,100,100,0,1",
        `Style: Topic,Inter,60,&H00FFFFFF,&H00FFFFFF,&H00111111,&H00111111,-1,0,0,0,100,100,0,0,${theme.headline},0,5,130,130,0,1`,
    ];
}

function rankPosition(position: number, count: number): Point {
    const column = (position - 1) % COLUMNS;
    const row = Math.floor((position - 1) / COLUMNS);
    const width = Math.min(count, COLUMNS);
    return { x: CENTRE + (column - (width - 1) / 2) * COLUMN_WIDTH, y: TOP + row * ROW_HEIGHT };
}

function event(
    interval: { start: number; end: number },
    point: Point,
    overlay: { style: string; text: string; tags?: string },
): string {
    const { style, text, tags = "" } = overlay;
    return `Dialogue: 0,${toAssTime(interval.start)},${toAssTime(interval.end)},${style},,0,0,0,,{\\q0\\pos(${point.x},${point.y})${tags}}${text}`;
}

function slotText(label: string): string {
    const letters = Array.from(label);
    if (letters.length <= MAX_SLOT_CHARACTERS) {
        return label;
    }

    return letters.slice(0, MAX_SLOT_CHARACTERS - 1).join("") + "…";
}

function gridEvents(item: GridItem, count: number, end: number): Array<string> {
    const { position, label, namedAt, at, assetId } = item;
    const point = rankPosition(position, count);
    const interval = { start: 0, end };
    const events = [
        event(interval, point, { style: "Badge", tags: "\\p1", text: BADGE_PATH }),
        event(interval, point, { style: "Rank", text: String(position) }),
    ];

    if (assetId !== undefined) {
        return events;
    }

    if (namedAt !== undefined) {
        events.push(
            event(
                { start: namedAt, end: at },
                { x: CENTRE, y: CARD_Y },
                { style: "Card", text: label, tags: POP },
            ),
        );
    }

    const text = slotText(label);
    const size = Math.min(SLOT_FONT_SIZE, Math.floor(SLOT_TEXT_WIDTH / text.length));
    events.push(
        event(
            { start: at, end },
            { x: point.x, y: point.y + SLOT_OFFSET },
            { style: "Slot", text, tags: `\\fs${size}` },
        ),
    );
    return events;
}

export function buildRankingGrid(plan: RankingPlan, words: ReadonlyArray<TranscriptWord>): string {
    const { style, items, topic, takes, outroAt } = plan;
    if (style === undefined || style === "list") {
        throw new RangeError("A grid requires a ranking style");
    }

    const end = outroAt ?? measureCutSeconds(takes);
    const events = items.flatMap((item) => gridEvents(item, items.length, end));
    let titleTags = "";
    if (style === "ranking") {
        titleTags = "\\1c&H111111&\\3c&H04FEFE&";
    }

    events.push(
        event(
            { start: 0, end },
            { x: CENTRE, y: TOPIC_Y },
            { style: "Topic", text: topic, tags: titleTags },
        ),
    );
    const captions = toPresenterCaptions(plan, words, CAPTION_WORDS).map((cue) =>
        event(
            cue,
            { x: CENTRE, y: CAPTION_Y },
            { style: "Caption", text: cue.words.map((word) => word.text).join(" ") },
        ),
    );
    return buildAssOverlay(gridStyles(style), [...events, ...captions]);
}

export type CardPlacement = EditVisualAsset & Point & { size: number };

export function rankingCards(plan: RankingPlan): Array<CardPlacement> {
    const { items, outroAt, takes } = plan;
    const end = outroAt ?? measureCutSeconds(takes);
    return items.flatMap(({ assetId, position, at, namedAt }) => {
        if (assetId === undefined) {
            return [];
        }

        const point = rankPosition(position, items.length);
        const cards = [
            { assetId, start: at, end, x: point.x, y: point.y + SLOT_OFFSET, size: SLOT_SIZE },
        ];
        if (namedAt !== undefined) {
            cards.push({ assetId, start: namedAt, end: at, x: CENTRE, y: CARD_Y, size: CARD_SIZE });
        }

        return cards;
    });
}

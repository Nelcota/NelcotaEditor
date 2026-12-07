-- Exports finished viral-format edits for the edit planner evaluation (scripts/evaluate-edit-planner.ts).
-- Read only. It leaves out people, emails, video titles and every id; it keeps the transcript, the
-- batch adjustments and the plan the person's Claude wrote, which is what the evaluation compares.
-- Run against production and save the output:
--   psql "$DATABASE_URL" -qAt -v ON_ERROR_STOP=1 -f scripts/export-edit-plan-samples.sql > samples.json
begin transaction read only;

with ranked as (
    select
        edits.format,
        edits.plan,
        edits.session_id,
        videos.duration_seconds,
        transcripts.words,
        row_number() over (partition by edits.format order by edits.created_at desc) as format_rank
    from edits
    join videos on videos.id = edits.video_id
    join transcripts on transcripts.video_id = edits.video_id
    where edits.status = 'done'
        and edits.format in ('this-or-that', 'generic', 'yap', 'dynamic-captions', 'ranking')
        and videos.duration_seconds is not null
)
select coalesce(
    json_agg(
        json_build_object(
            'format', ranked.format,
            'durationSeconds', ranked.duration_seconds,
            'words', ranked.words,
            'adjustments', coalesce(
                (
                    select json_agg(edit_session_notes.body order by edit_session_notes.created_at)
                    from edit_session_notes
                    where edit_session_notes.session_id = ranked.session_id
                ),
                '[]'::json
            ),
            'referencePlan', ranked.plan - 'videoId' - 'sessionId'
        )
    ),
    '[]'::json
)
from ranked
where ranked.format_rank <= 4;

commit;

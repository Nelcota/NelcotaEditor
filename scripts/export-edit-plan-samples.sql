-- Exports finished viral-format edits for the edit planner evaluation (scripts/evaluate-edit-planner.ts).
-- Read only. It leaves out people, emails, titles and every id: the plan loses its videoId,
-- sessionId, title and visualAssets (whose asset ids point at the person's files). It keeps the
-- transcript, the batch adjustments and the rest of the plan the person's Claude wrote, which is
-- what the evaluation compares. The output is production data: samples.json is in .gitignore.
-- Run against production and save the output:
--   psql "$DATABASE_URL" -qAt -v ON_ERROR_STOP=1 -f scripts/export-edit-plan-samples.sql > samples.json
begin transaction read only;

-- The transcript is the current one, so it reflects caption edits made after the plan was written.
with latest_per_video as (
    select distinct on (edits.video_id)
        edits.format,
        edits.plan,
        edits.created_at,
        videos.duration_seconds,
        transcripts.words,
        edit_sessions.user_id as session_user_id,
        edit_sessions.format as session_format,
        edit_sessions.number as session_number
    from edits
    join videos on videos.id = edits.video_id
    join transcripts on transcripts.video_id = edits.video_id
    left join edit_sessions on edit_sessions.id = edits.session_id
    where edits.status = 'done'
        and edits.format in ('this-or-that', 'generic', 'yap', 'dynamic-captions', 'ranking')
        and videos.duration_seconds is not null
    order by edits.video_id, edits.created_at desc
),
ranked as (
    select
        latest_per_video.format,
        latest_per_video.plan,
        latest_per_video.duration_seconds,
        latest_per_video.words,
        latest_per_video.session_user_id,
        latest_per_video.session_format,
        latest_per_video.session_number,
        row_number() over (
            partition by latest_per_video.format
            order by latest_per_video.created_at desc
        ) as format_rank
    from latest_per_video
)
select coalesce(
    json_agg(
        json_build_object(
            'format', ranked.format,
            'durationSeconds', ranked.duration_seconds,
            'words', ranked.words,
            -- The adjustments list_edit_queue gave Claude (listFormatNotes): the latest 30
            -- (MAX_SESSION_NOTES) notes of the person's batches in the format, up to this batch,
            -- oldest first. An edit made outside a batch had none, so it gets an empty list.
            'adjustments', coalesce(
                (
                    select json_agg(latest_notes.body order by latest_notes.created_at, latest_notes.id)
                    from (
                        select edit_session_notes.id, edit_session_notes.body, edit_session_notes.created_at
                        from edit_session_notes
                        join edit_sessions as note_sessions
                            on note_sessions.id = edit_session_notes.session_id
                        where note_sessions.user_id = ranked.session_user_id
                            and note_sessions.format = ranked.session_format
                            and note_sessions.number <= ranked.session_number
                        order by edit_session_notes.created_at desc, edit_session_notes.id desc
                        limit 30
                    ) as latest_notes
                ),
                '[]'::json
            ),
            'referencePlan', ranked.plan - 'videoId' - 'sessionId' - 'title' - 'visualAssets'
        )
    ),
    '[]'::json
)
from ranked
where ranked.format_rank <= 4;

commit;

// Plain-English names for the action codes the server writes to the audit log.
const ACTIONS = {
    UPDATE_USER: 'Changed a player',
    UNLOCK_USER: 'Unlocked a player',
    RESET_XP: 'Reset a player\u2019s XP',
    DELETE_GAME_RESULT: 'Deleted a score',
    UPDATE_ACHIEVEMENT: 'Edited an achievement',
    CREATE_PASSAGE: 'Added a passage',
    UPDATE_PASSAGE: 'Edited a passage',
    DELETE_PASSAGE: 'Deleted a passage',
    IMPORT_PASSAGES: 'Imported passages',
    UPDATE_LESSON: 'Edited a lesson',
};

export const actionLabel = (code) =>
    ACTIONS[code] ?? String(code ?? '').toLowerCase().replace(/_/g, ' ');

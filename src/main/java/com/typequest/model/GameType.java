package com.typequest.model;

public enum GameType {

    TYPING_SPEED_CHALLENGE,
    TYPING_RACE,
    WORD_SURVIVAL,
    SPACE_MISSION,
    NINJA_WORD_STRIKE,

    // Phone games: played by tapping or short typing rounds.
    KEY_MATCH,
    WORD_BUILDER,
    FINGER_TRAINER,
    QUICK_FIRE,

    // Legacy values kept so existing rows and older clients keep working.
    WORD_RAIN,
    ZOMBIE_TYPING_DEFENSE

}

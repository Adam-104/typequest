// Major updates only: new games, new features, removed features.
// Bug fixes and small tweaks do NOT get an entry, so the card stays rare and worth reading.
//
// To announce something: add a new object at the TOP of this list with a new unique `id`.
// Players who have not seen that id see the card once. Tag each item 'new', 'improved' or 'removed'.
// A release with several sections shows them as tabs.
export const RELEASES = [
    {
        id: '2026-12-games-phone',
        title: 'What’s new in TypeQuest',
        intro: 'Every game now plays differently, and phones get games of their own.',
        sections: [
            {
                label: 'Games',
                items: [
                    {tag: 'improved', icon: '🏎️', title: 'Typing Racer', text: 'A real 4-lane track with 3 rivals. 20 clean letters in a row fire nitro.'},
                    {tag: 'improved', icon: '🧱', title: 'Word Survival', text: 'Words land as blocks in a tower. Clear them before it falls.'},
                    {tag: 'improved', icon: '🚀', title: 'Space Mission', text: 'Type to fire your laser at enemies and beat the bosses.'},
                    {tag: 'improved', icon: '🥷', title: 'Ninja Word Strike', text: 'Slice flying words, build a chain, never type a bomb.'},
                    {tag: 'new', icon: '✨', title: 'Previews and tips', text: 'Every game card shows a live preview and a one-line warning.'},
                ],
            },
            {
                label: 'On your phone',
                note: 'These four appear on the Games page when your screen is small.',
                items: [
                    {tag: 'new', icon: '🎯', title: 'Key Match', text: 'Tap the key that matches the big letter.'},
                    {tag: 'new', icon: '🔤', title: 'Word Builder', text: 'Tap jumbled letters to spell the word.'},
                    {tag: 'new', icon: '🖐️', title: 'Finger Trainer', text: 'Learn which finger presses which key.'},
                    {tag: 'new', icon: '⚡', title: 'Quick Fire', text: 'Type short words before the bar runs out.'},
                ],
            },
        ],
    },
];

export const TAG_LABELS = {new: 'New', improved: 'Improved', removed: 'Removed'};

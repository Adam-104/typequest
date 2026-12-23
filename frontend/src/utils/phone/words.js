// Word Builder: a word and a clue. Short, common words first.
export const BUILDER_WORDS = [
    ['code', 'What programmers write'],
    ['type', 'What you do on a keyboard'],
    ['keys', 'You press them to type'],
    ['mouse', 'Moves the cursor'],
    ['screen', 'Shows what the computer is doing'],
    ['speed', 'How fast you go'],
    ['learn', 'Gain a new skill'],
    ['laptop', 'A portable computer'],
    ['phone', 'You are holding one'],
    ['typing', 'The skill you are practising'],
    ['finger', 'You use ten of them'],
    ['screen', 'A display'],
    ['python', 'A programming language and a snake'],
    ['server', 'A computer that answers requests'],
    ['browser', 'You open websites in it'],
    ['network', 'Computers connected together'],
    ['program', 'A set of instructions'],
    ['keyboard', 'The thing with all the letters'],
    ['password', 'A secret you type to log in'],
    ['monitor', 'Another word for a computer screen'],
    ['practice', 'Do it again and again to improve'],
    ['accuracy', 'Hitting the right key, not just fast'],
    ['database', 'Where an app stores its data'],
    ['internet', 'The worldwide network'],
];

// Quick Fire: short words grouped by length so the round gets harder.
export const QUICK_WORDS = {
    short: ['cat', 'sun', 'run', 'cup', 'map', 'pen', 'sky', 'fox', 'hat', 'bus', 'key', 'web', 'fan', 'jam', 'owl'],
    medium: ['table', 'green', 'story', 'cloud', 'brave', 'light', 'plant', 'music', 'river', 'smile', 'happy', 'clock', 'train', 'paper', 'fruit'],
    long: ['monitor', 'journey', 'picture', 'network', 'balance', 'history', 'morning', 'kitchen', 'diamond', 'passion', 'library', 'penguin'],
};

export function shuffle(list, random = Math.random) {
    const copy = [...list];

    for (let index = copy.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));

        [copy[index], copy[other]] = [copy[other], copy[index]];
    }

    return copy;
}

// Scramble a word so it never comes back in the original order.
export function scramble(word, random = Math.random) {
    const letters = word.split('');

    if (new Set(letters).size < 2) return letters;

    let result = shuffle(letters, random);

    for (let attempt = 0; attempt < 8 && result.join('') === word; attempt += 1) {
        result = shuffle(letters, random);
    }

    return result;
}

// Quick Fire: which word list, and how many seconds you get, by progress.
export function quickRound(done) {
    const pool = done < 5 ? QUICK_WORDS.short : done < 12 ? QUICK_WORDS.medium : QUICK_WORDS.long;

    return {pool, seconds: done < 5 ? 5 : done < 12 ? 6.5 : 8};
}

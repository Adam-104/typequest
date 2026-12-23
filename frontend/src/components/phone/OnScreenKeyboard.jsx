import {ROWS, fingerOf} from '../../utils/phone/keyboard';

// A letter keyboard drawn on the screen, for games played by tapping.
//
//   highlight  key to light up (Finger Trainer)
//   wrong      key that was just tapped wrongly (shakes red)
//   fingers    colour the keys by finger
export default function OnScreenKeyboard({onPress, highlight, wrong, fingers = false, disabled = false}) {
    return (
        <div className="ph-keyboard" role="group" aria-label="On-screen keyboard">
            {ROWS.map((row, index) => (
                <div className={`ph-row ph-row-${index}`} key={row}>
                    {row.split('').map((key) => (
                        <button
                            key={key}
                            type="button"
                            className={
                                'ph-key'
                                + (highlight === key ? ' is-target' : '')
                                + (wrong === key ? ' is-wrong' : '')
                            }
                            data-finger={fingers ? fingerOf(key) : undefined}
                            disabled={disabled}
                            onPointerDown={(event) => {
                                event.preventDefault();
                                onPress(key);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    onPress(key);
                                }
                            }}
                            aria-label={key}
                        >
                            {key}
                        </button>
                    ))}
                </div>
            ))}
        </div>
    );
}

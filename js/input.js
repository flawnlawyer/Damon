// js/input.js — Keyboard input manager

export const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    attack: false,
    pause: false,
};

// one-shot callbacks (cleared each frame by consumer)
export const pressed = {
    attack: false,
    pause: false,
};

const keyMap = {
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ' ': 'attack',
    p: 'pause', P: 'pause',
    Escape: 'pause',
};

window.addEventListener('keydown', e => {
    const action = keyMap[e.key];
    if (!action) return;
    if (e.key === ' ') e.preventDefault(); // prevent scroll

    if (!keys[action]) {
        // rising edge → set pressed flag
        if (action === 'attack') pressed.attack = true;
        if (action === 'pause') pressed.pause = true;
    }
    keys[action] = true;
});

window.addEventListener('keyup', e => {
    const action = keyMap[e.key];
    if (action) keys[action] = false;
});

export function clearPressed() {
    pressed.attack = false;
    pressed.pause = false;
}

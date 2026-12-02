// VOID HARRIER — keyboard + mouse, held keys and one-shot action queue
// the game loop consumes each tick. Mouse aim is in canvas pixels.
export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: [], // one-shot keys, drained by the game each tick
    mouse: { x: 480, y: 320, down: false },
    clicked: false, // one-shot mouse click, drained by the game each tick
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.push(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  input.held = (key) => input.keys.has(key);
  input.axis = () => {
    let x = 0;
    let y = 0;
    if (input.held('a') || input.held('arrowleft')) x -= 1;
    if (input.held('d') || input.held('arrowright')) x += 1;
    if (input.held('w') || input.held('arrowup')) y -= 1;
    if (input.held('s') || input.held('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };
  input.drainPressed = () => {
    const out = input.pressed;
    input.pressed = [];
    return out;
  };
  input.drainClick = () => {
    const out = input.clicked;
    input.clicked = false;
    return out;
  };
  return input;
}

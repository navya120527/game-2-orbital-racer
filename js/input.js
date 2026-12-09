/**
 * Player Input Module — Orbital Racer
 * Tracks keyboard and mouse input mapped to the 1280x720 logical Canvas space.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function createInputManager(canvas, logicalWidth, logicalHeight) {
    const keysDown = new Set();
    const keysJustPressed = new Set();

    const mouse = {
      x: logicalWidth / 2,
      y: logicalHeight / 2,
      isDown: false,
      justPressed: false
    };

    function toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return { x: mouse.x, y: mouse.y };
      }
      return {
        x: (clientX - rect.left) * (logicalWidth / rect.width),
        y: (clientY - rect.top) * (logicalHeight / rect.height)
      };
    }

    function onKeyDown(e) {
      if (
        e.code === "Space" ||
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight"
      ) {
        e.preventDefault();
      }
      if (!keysDown.has(e.code)) {
        keysJustPressed.add(e.code);
      }
      keysDown.add(e.code);
    }

    function onKeyUp(e) {
      keysDown.delete(e.code);
    }

    function onBlur() {
      keysDown.clear();
      keysJustPressed.clear();
      mouse.isDown = false;
    }

    function onMouseMove(e) {
      const p = toLogical(e.clientX, e.clientY);
      mouse.x = p.x;
      mouse.y = p.y;
    }

    function onMouseDown(e) {
      if (e.button !== 0) return;
      const p = toLogical(e.clientX, e.clientY);
      mouse.x = p.x;
      mouse.y = p.y;
      mouse.isDown = true;
      mouse.justPressed = true;
    }

    function onMouseUp(e) {
      if (e.button !== 0) return;
      mouse.isDown = false;
    }

    global.addEventListener("keydown", onKeyDown);
    global.addEventListener("keyup", onKeyUp);
    global.addEventListener("blur", onBlur);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mousedown", onMouseDown);
    global.addEventListener("mouseup", onMouseUp);

    return {
      mouse: mouse,
      isKeyDown: function (code) {
        return keysDown.has(code);
      },
      wasKeyJustPressed: function (code) {
        return keysJustPressed.has(code);
      },
      endFrame: function () {
        keysJustPressed.clear();
        mouse.justPressed = false;
      }
    };
  }

  OR.Input = {
    createInputManager: createInputManager
  };
})(window);

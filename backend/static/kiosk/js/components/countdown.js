/* =========================================================
   Countdown — reusable countdown timer component
   ========================================================= */
const Countdown = {
  /**
   * Start a countdown.
   * @param {number}      seconds    - Total seconds to count down from
   * @param {HTMLElement} displayEl  - Element to update with MM:SS text
   * @param {Function}    onExpire   - Called when counter reaches 0
   * @param {Function}    [onTick]   - Called every second with (remaining) — optional
   * @returns {number} intervalId — caller must store to clearInterval on cleanup
   */
  start(seconds, displayEl, onExpire, onTick) {
    let remaining = seconds;

    const update = () => {
      const m = String(Math.floor(remaining / 60)).padStart(2, '0');
      const s = String(remaining % 60).padStart(2, '0');
      if (displayEl) {
        displayEl.textContent = `${m}:${s}`;
        if (remaining <= 60) {
          displayEl.classList.add('urgent');
        } else {
          displayEl.classList.remove('urgent');
        }
      }
      if (onTick) onTick(remaining);
    };

    update(); // immediate first render

    const id = setInterval(() => {
      remaining--;
      update();
      if (remaining <= 0) {
        clearInterval(id);
        if (onExpire) onExpire();
      }
    }, 1000);

    return id;
  },
};

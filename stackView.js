(function (global) {
  "use strict";

  const FreeDox = (global.FreeDox = global.FreeDox || {});

  class StackView {
    constructor(elements) {
      this.stackListEl = elements.stackListEl;
      this.pushBadgeEl = elements.pushBadgeEl;
      this.popBadgeEl = elements.popBadgeEl;
      this.eduEl = elements.eduEl;
      this.badgeTimer = null;
    }

    update(state, stepInfo) {
      this.renderStackItems(state);
      this.flashIndicator(stepInfo ? stepInfo.op : null);

      if (stepInfo && stepInfo.explanation) {
        this.eduEl.innerHTML = stepInfo.explanation;
      } else if (state.status === "idle") {
        this.eduEl.innerHTML =
          "<strong>How it works:</strong> Each newly visited cell is <em>PUSHed</em> onto the top of the stack. At a dead end, the spider <em>POPs</em> the top cell to backtrack.";
      }
    }

    renderStackItems(state) {
      const stack = state.stack;
      this.stackListEl.innerHTML = "";

      if (stack.length === 0) {
        const empty = document.createElement("li");
        empty.className = "stack-empty";
        empty.textContent = "Stack is empty";
        this.stackListEl.appendChild(empty);
        return;
      }

      // Render TOP of stack at the top of the list (LIFO visual)
      for (let i = stack.length - 1; i >= 0; i--) {
        const cell = stack[i];
        const isTop = i === stack.length - 1;
        const isSolved = state.status === "solved";

        const li = document.createElement("li");
        li.className = "stack-item";
        if (isSolved) {
          li.classList.add("stack-item--path");
        } else if (isTop) {
          li.classList.add("stack-item--top");
        }

        const label = document.createElement("span");
        let roleSuffix = "";
        if (i === 0) roleSuffix = " • Start A";
        if (isSolved && isTop) roleSuffix = " • Exit B";
        label.textContent = `Cell (${cell.row}, ${cell.col})${roleSuffix}`;

        const badge = document.createElement("span");
        badge.className = "stack-item-badge";
        if (isSolved) {
          badge.textContent = `PATH #${i + 1}`;
        } else if (isTop) {
          badge.textContent = "TOP";
        } else {
          badge.textContent = `#${i + 1}`;
        }

        li.appendChild(label);
        li.appendChild(badge);
        this.stackListEl.appendChild(li);
      }
    }

    flashIndicator(op) {
      clearTimeout(this.badgeTimer);
      this.pushBadgeEl.classList.remove("is-active");
      this.popBadgeEl.classList.remove("is-active");

      if (op === "PUSH") {
        this.pushBadgeEl.classList.add("is-active");
      } else if (op === "POP") {
        this.popBadgeEl.classList.add("is-active");
      }

      if (op === "PUSH" || op === "POP") {
        this.badgeTimer = setTimeout(() => {
          this.pushBadgeEl.classList.remove("is-active");
          this.popBadgeEl.classList.remove("is-active");
        }, 420);
      }
    }
  }

  FreeDox.StackView = StackView;
})(window);

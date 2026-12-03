(function (global) {
  "use strict";

  const FreeDox = (global.FreeDox = global.FreeDox || {});

  document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const canvas = document.getElementById("mazeCanvas");
    const btnStart = document.getElementById("btnStart");
    const btnPause = document.getElementById("btnPause");
    const btnResume = document.getElementById("btnResume");
    const btnRestart = document.getElementById("btnRestart");
    const btnNewMaze = document.getElementById("btnNewMaze");
    const mazeSizeSelect = document.getElementById("mazeSizeSelect");
    const speedSlider = document.getElementById("speedSlider");
    const speedValue = document.getElementById("speedValue");

    const movesCountEl = document.getElementById("movesCount");
    const poppedCountEl = document.getElementById("poppedCount");
    const stackSizeCountEl = document.getElementById("stackSizeCount");

    const statusTagEl = document.getElementById("statusTag");
    const statusMessageEl = document.getElementById("statusMessage");

    const successModal = document.getElementById("successModal");
    const finalMovesEl = document.getElementById("finalMoves");
    const finalPoppedEl = document.getElementById("finalPopped");
    const finalPathLengthEl = document.getElementById("finalPathLength");
    const btnModalReplay = document.getElementById("btnModalReplay");
    const btnModalNewMaze = document.getElementById("btnModalNewMaze");

    const renderer = new FreeDox.MazeRenderer(canvas);
    const stackView = new FreeDox.StackView({
      stackListEl: document.getElementById("stackList"),
      pushBadgeEl: document.getElementById("indicatorPush"),
      popBadgeEl: document.getElementById("indicatorPop"),
      eduEl: document.getElementById("eduExplanation")
    });

    // App State
    let maze = null;
    let solver = null;
    let isRunning = false;
    let isPaused = false;
    let rafId = null;

    // Animation state for smooth spider movement
    let animFrom = { row: 0, col: 0 };
    let animTo = { row: 0, col: 0 };
    let animProgress = 1;
    let spiderAngle = 0;
    let walkPhase = 0;
    let lastTimestamp = 0;

    function getStepDurationMs() {
      const speed = Number(speedSlider.value); // 1..10
      return Math.max(55, 620 - speed * 54);
    }

    function updateCounters(state) {
      movesCountEl.textContent = String(state.moves);
      poppedCountEl.textContent = String(state.poppedCount);
      stackSizeCountEl.textContent = String(state.stack.length);
    }

    function updateButtons() {
      const solved = solver && solver.status === "solved";
      btnStart.disabled = isRunning || isPaused || solved;
      btnPause.disabled = !isRunning || isPaused || solved;
      btnResume.disabled = !isPaused || solved;
    }

    function setStatusBanner(tag, tagClass, htmlMessage) {
      statusTagEl.textContent = tag;
      statusTagEl.className = "status-tag";
      if (tagClass) statusTagEl.classList.add(tagClass);
      statusMessageEl.innerHTML = htmlMessage;
    }

    function initMaze(generateNew) {
      stopLoop();
      isRunning = false;
      isPaused = false;
      hideModal();

      const size = Number(mazeSizeSelect.value);
      if (generateNew || !maze) {
        maze = FreeDox.Maze.createMaze(size);
      }

      solver = new FreeDox.DFSSolver(maze);
      animFrom = { ...maze.start };
      animTo = { ...maze.start };
      animProgress = 1;
      spiderAngle = 0;
      walkPhase = 0;

      const state = solver.getState();
      updateCounters(state);
      stackView.update(state, null);
      setStatusBanner(
        "READY",
        "",
        "Spider is waiting at entrance <strong>A</strong>. Press <strong>Start</strong> to begin Depth-First Search!"
      );
      updateButtons();
      renderCurrentFrame();
    }

    function renderCurrentFrame() {
      const t = Math.min(1, animProgress);
      const spiderVisual = {
        row: animFrom.row + (animTo.row - animFrom.row) * t,
        col: animFrom.col + (animTo.col - animFrom.col) * t,
        angle: spiderAngle,
        walkPhase
      };
      renderer.render(maze, solver.getState(), spiderVisual);
    }

    function performNextStep() {
      const stepInfo = solver.step();
      if (!stepInfo) {
        finishSimulation();
        return;
      }

      animFrom = { ...stepInfo.from };
      animTo = { ...stepInfo.to };
      animProgress = animFrom.row === animTo.row && animFrom.col === animTo.col ? 1 : 0;

      const dr = animTo.row - animFrom.row;
      const dc = animTo.col - animFrom.col;
      if (dr !== 0 || dc !== 0) {
        spiderAngle = Math.atan2(dr, dc);
      }

      const state = solver.getState();
      updateCounters(state);
      stackView.update(state, stepInfo);

      if (stepInfo.op === "PUSH") {
        setStatusBanner("PUSH", "status-tag--push", stepInfo.statusText);
      } else if (stepInfo.op === "POP") {
        setStatusBanner("POP / BACKTRACK", "status-tag--pop", stepInfo.statusText);
      } else if (stepInfo.op === "DONE") {
        setStatusBanner("SOLVED", "status-tag--done", stepInfo.statusText);
        finishSimulation();
      }
    }

    function finishSimulation() {
      stopLoop();
      isRunning = false;
      isPaused = false;
      updateButtons();
      renderCurrentFrame();

      const state = solver.getState();
      finalMovesEl.textContent = String(state.moves);
      finalPoppedEl.textContent = String(state.poppedCount);
      finalPathLengthEl.textContent = `${state.stack.length} cells`;
      successModal.classList.remove("hidden");
    }

    function hideModal() {
      successModal.classList.add("hidden");
    }

    function tick(timestamp) {
      if (!isRunning || isPaused) return;

      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      const stepDuration = getStepDurationMs();

      if (animProgress < 1) {
        animProgress = Math.min(1, animProgress + dt / stepDuration);
        walkPhase += dt * 0.035;
      } else {
        performNextStep();
      }

      renderCurrentFrame();

      if (isRunning && !isPaused) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function startLoop() {
      lastTimestamp = 0;
      rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    // Event Listeners
    btnStart.addEventListener("click", () => {
      if (solver.status === "solved") return;
      isRunning = true;
      isPaused = false;
      updateButtons();
      performNextStep();
      renderCurrentFrame();
      if (solver.status !== "solved") {
        startLoop();
      }
    });

    btnPause.addEventListener("click", () => {
      if (!isRunning || isPaused) return;
      isPaused = true;
      stopLoop();
      updateButtons();
      setStatusBanner("PAUSED", "", "Simulation paused. Press <strong>Resume</strong> to continue.");
    });

    btnResume.addEventListener("click", () => {
      if (!isPaused) return;
      isPaused = false;
      updateButtons();
      setStatusBanner("RUNNING", "status-tag--push", "Resuming Depth-First Search...");
      startLoop();
    });

    btnRestart.addEventListener("click", () => {
      initMaze(false);
    });

    btnNewMaze.addEventListener("click", () => {
      initMaze(true);
    });

    mazeSizeSelect.addEventListener("change", () => {
      initMaze(true);
    });

    speedSlider.addEventListener("input", () => {
      speedValue.textContent = `${speedSlider.value}x`;
    });

    btnModalReplay.addEventListener("click", () => {
      initMaze(false);
    });

    btnModalNewMaze.addEventListener("click", () => {
      initMaze(true);
    });

    // Initialize first maze on load
    initMaze(true);
  });
})(window);

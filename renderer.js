(function (global) {
  "use strict";

  const FreeDox = (global.FreeDox = global.FreeDox || {});

  class MazeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
    }

    render(maze, state, spiderVisual) {
      if (!maze) return;

      const ctx = this.ctx;
      const width = this.canvas.width;
      const height = this.canvas.height;
      const size = maze.size;
      const pad = 12;
      const boardSize = Math.min(width, height) - pad * 2;
      const cellSize = boardSize / size;

      ctx.clearRect(0, 0, width, height);

      // Background
      ctx.fillStyle = "#0b1120";
      ctx.fillRect(0, 0, width, height);

      const inStackSet = new Set(state.stack.map((c) => `${c.row},${c.col}`));
      const poppedSet = state.poppedSet;
      const finalPathSet = state.finalPathSet;

      // 1. Draw cell fills
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const x = pad + c * cellSize;
          const y = pad + r * cellSize;
          const key = `${r},${c}`;

          let fill = "#162033";
          if (finalPathSet.has(key)) {
            fill = "rgba(168, 85, 247, 0.38)";
          } else if (poppedSet.has(key)) {
            fill = "rgba(244, 63, 94, 0.28)";
          } else if (inStackSet.has(key)) {
            fill = "rgba(56, 189, 248, 0.25)";
          }

          ctx.fillStyle = fill;
          ctx.fillRect(x, y, cellSize, cellSize);

          // Subtle inner dot for popped dead-end cells
          if (poppedSet.has(key) && !finalPathSet.has(key)) {
            ctx.fillStyle = "rgba(251, 113, 133, 0.55)";
            ctx.beginPath();
            ctx.arc(x + cellSize / 2, y + cellSize / 2, cellSize * 0.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 2. Draw Start (A) and Exit (B) highlights
      this.drawMarker(maze.start.row, maze.start.col, "A", "#10b981", pad, cellSize);
      this.drawMarker(maze.exit.row, maze.exit.col, "B", "#f59e0b", pad, cellSize);

      // 3. Draw final path line if solved
      if (state.status === "solved" && state.stack.length > 1) {
        ctx.save();
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = Math.max(3, cellSize * 0.16);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        state.stack.forEach((cell, idx) => {
          const cx = pad + (cell.col + 0.5) * cellSize;
          const cy = pad + (cell.row + 0.5) * cellSize;
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
        ctx.restore();
      }

      // 4. Draw Maze Walls
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = Math.max(2, cellSize * 0.08);
      ctx.lineCap = "round";

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const cell = maze.grid[r][c];
          const x = pad + c * cellSize;
          const y = pad + r * cellSize;

          ctx.beginPath();
          if (cell.walls.top) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + cellSize, y);
          }
          if (cell.walls.right) {
            ctx.moveTo(x + cellSize, y);
            ctx.lineTo(x + cellSize, y + cellSize);
          }
          if (cell.walls.bottom) {
            ctx.moveTo(x, y + cellSize);
            ctx.lineTo(x + cellSize, y + cellSize);
          }
          if (cell.walls.left) {
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + cellSize);
          }
          ctx.stroke();
        }
      }

      // 5. Draw Animated Spider
      const sx = pad + (spiderVisual.col + 0.5) * cellSize;
      const sy = pad + (spiderVisual.row + 0.5) * cellSize;
      this.drawSpider(sx, sy, cellSize * 0.34, spiderVisual.angle, spiderVisual.walkPhase);
    }

    drawMarker(row, col, label, color, pad, cellSize) {
      const ctx = this.ctx;
      const x = pad + col * cellSize;
      const y = pad + row * cellSize;

      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

      ctx.globalAlpha = 1;
      ctx.font = `800 ${Math.max(12, Math.floor(cellSize * 0.42))}px "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = color;
      ctx.fillText(label, x + cellSize / 2, y + cellSize / 2);
      ctx.restore();
    }

    drawSpider(cx, cy, radius, angle, walkPhase) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // 8 animated legs (4 per side)
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = Math.max(1.5, radius * 0.14);
      ctx.lineCap = "round";

      const legAngles = [-0.85, -0.35, 0.25, 0.75];
      legAngles.forEach((baseAngle, idx) => {
        const wiggle = Math.sin(walkPhase + idx * 1.4) * 0.18;
        // Left side legs
        this.drawLeg(ctx, radius, Math.PI + baseAngle + wiggle, -1);
        // Right side legs
        this.drawLeg(ctx, radius, -baseAngle - wiggle, 1);
      });

      // Abdomen
      ctx.fillStyle = "#1e1b4b";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = Math.max(1.5, radius * 0.12);
      ctx.beginPath();
      ctx.ellipse(-radius * 0.28, 0, radius * 0.58, radius * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head / Cephalothorax
      ctx.fillStyle = "#312e81";
      ctx.beginPath();
      ctx.arc(radius * 0.34, 0, radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing Eyes
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(radius * 0.5, -radius * 0.13, radius * 0.09, 0, Math.PI * 2);
      ctx.arc(radius * 0.5, radius * 0.13, radius * 0.09, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawLeg(ctx, radius, angle, sideSign) {
      const startX = Math.cos(angle) * radius * 0.25;
      const startY = Math.sin(angle) * radius * 0.25;
      const kneeX = Math.cos(angle) * radius * 0.85;
      const kneeY = Math.sin(angle) * radius * 0.85 + sideSign * radius * 0.15;
      const tipX = Math.cos(angle) * radius * 1.25;
      const tipY = Math.sin(angle) * radius * 1.25;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }
  }

  FreeDox.MazeRenderer = MazeRenderer;
})(window);

(function (global) {
  "use strict";

  const FreeDox = (global.FreeDox = global.FreeDox || {});

  function cellKey(cell) {
    return `${cell.row},${cell.col}`;
  }

  function formatCoord(cell) {
    return `(${cell.row}, ${cell.col})`;
  }

  class DFSSolver {
    constructor(maze) {
      this.maze = maze;
      this.reset();
    }

    reset() {
      this.stack = [];
      this.visited = new Set();
      this.poppedSet = new Set();
      this.finalPathSet = new Set();
      this.moves = 0;
      this.poppedCount = 0;
      this.status = "idle"; // "idle" | "running" | "solved"
      this.lastOp = null;
    }

    getState() {
      return {
        stack: this.stack,
        visited: this.visited,
        poppedSet: this.poppedSet,
        finalPathSet: this.finalPathSet,
        moves: this.moves,
        poppedCount: this.poppedCount,
        status: this.status,
        lastOp: this.lastOp
      };
    }

    step() {
      if (this.status === "solved") {
        return null;
      }

      // First step: PUSH entrance A onto the stack
      if (this.status === "idle") {
        const start = { ...this.maze.start };
        this.stack.push(start);
        this.visited.add(cellKey(start));
        this.status = "running";
        this.lastOp = "PUSH";

        return {
          op: "PUSH",
          from: start,
          to: start,
          statusText: `Spider entered at A ${formatCoord(start)}.`,
          explanation: `<strong>PUSH ${formatCoord(start)}:</strong> Entrance <strong>A</strong> is pushed onto the empty stack. In LIFO, this is now the <strong>TOP</strong> cell.`
        };
      }

      const current = this.stack[this.stack.length - 1];

      // Check if Exit B is reached
      if (current.row === this.maze.exit.row && current.col === this.maze.exit.col) {
        this.status = "solved";
        this.lastOp = "DONE";
        this.stack.forEach((cell) => this.finalPathSet.add(cellKey(cell)));

        return {
          op: "DONE",
          from: current,
          to: current,
          statusText: `Exit B ${formatCoord(current)} reached! Spider is free!`,
          explanation: `<strong>GOAL REACHED:</strong> The ${this.stack.length} cells remaining in the stack form the exact final path from <strong>A</strong> to <strong>B</strong>.`
        };
      }

      // Look for an unvisited passable neighbor (DFS exploration)
      const neighbors = FreeDox.Maze.getPassableNeighbors(this.maze, current.row, current.col);
      const next = neighbors.find((n) => !this.visited.has(cellKey(n)));

      if (next) {
        this.visited.add(cellKey(next));
        this.stack.push(next);
        this.moves += 1;
        this.lastOp = "PUSH";

        return {
          op: "PUSH",
          from: current,
          to: next,
          statusText: `Exploring forward from ${formatCoord(current)} to ${formatCoord(next)}.`,
          explanation: `<strong>PUSH ${formatCoord(next)}:</strong> Unvisited neighbor found! Pushed onto the <strong>TOP</strong> of the stack.`
        };
      }

      // Dead end reached: POP current cell and backtrack
      const popped = this.stack.pop();
      this.poppedSet.add(cellKey(popped));
      this.poppedCount += 1;
      this.moves += 1;
      this.lastOp = "POP";

      const backTo = this.stack[this.stack.length - 1] || this.maze.start;

      return {
        op: "POP",
        from: popped,
        to: backTo,
        statusText: `Dead end at ${formatCoord(popped)}! Backtracking to ${formatCoord(backTo)}.`,
        explanation: `<strong>POP ${formatCoord(popped)}:</strong> No unvisited neighbors! Popped the <strong>TOP</strong> cell (LIFO) and returned to ${formatCoord(backTo)}.`
      };
    }
  }

  FreeDox.DFSSolver = DFSSolver;
})(window);

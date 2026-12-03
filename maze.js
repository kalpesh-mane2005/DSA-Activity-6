(function (global) {
  "use strict";

  const FreeDox = (global.FreeDox = global.FreeDox || {});

  const DIRECTIONS = [
    { name: "top", dr: -1, dc: 0, opposite: "bottom" },
    { name: "right", dr: 0, dc: 1, opposite: "left" },
    { name: "bottom", dr: 1, dc: 0, opposite: "top" },
    { name: "left", dr: 0, dc: -1, opposite: "right" }
  ];

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /**
   * Generates a square perfect maze using randomized DFS (recursive backtracker).
   * Start is top-left (0, 0) [A] and Exit is bottom-right (size - 1, size - 1) [B].
   */
  function createMaze(size) {
    const grid = Array.from({ length: size }, (_, row) =>
      Array.from({ length: size }, (_, col) => ({
        row,
        col,
        walls: { top: true, right: true, bottom: true, left: true }
      }))
    );

    const visited = Array.from({ length: size }, () => Array(size).fill(false));
    const stack = [{ row: 0, col: 0 }];
    visited[0][0] = true;

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const candidates = [];

      for (const dir of DIRECTIONS) {
        const nr = current.row + dir.dr;
        const nc = current.col + dir.dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && !visited[nr][nc]) {
          candidates.push({ dir, nr, nc });
        }
      }

      if (candidates.length > 0) {
        shuffle(candidates);
        const chosen = candidates[0];
        grid[current.row][current.col].walls[chosen.dir.name] = false;
        grid[chosen.nr][chosen.nc].walls[chosen.dir.opposite] = false;
        visited[chosen.nr][chosen.nc] = true;
        stack.push({ row: chosen.nr, col: chosen.nc });
      } else {
        stack.pop();
      }
    }

    return {
      size,
      grid,
      start: { row: 0, col: 0 },
      exit: { row: size - 1, col: size - 1 }
    };
  }

  /**
   * Returns passable adjacent cells in deterministic exploration order (Right, Down, Left, Up).
   */
  function getPassableNeighbors(maze, row, col) {
    const cell = maze.grid[row][col];
    const neighbors = [];
    const orderedDirs = [
      { name: "right", dr: 0, dc: 1 },
      { name: "bottom", dr: 1, dc: 0 },
      { name: "left", dr: 0, dc: -1 },
      { name: "top", dr: -1, dc: 0 }
    ];

    for (const dir of orderedDirs) {
      if (!cell.walls[dir.name]) {
        neighbors.push({ row: row + dir.dr, col: col + dir.dc });
      }
    }
    return neighbors;
  }

  FreeDox.Maze = {
    createMaze,
    getPassableNeighbors
  };
})(window);

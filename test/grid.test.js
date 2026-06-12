describe("Grid", function () {
  it("creates an empty grid of the given size", function () {
    var grid = new Grid(4);
    expect(grid.size).toBe(4);
    expect(grid.cells.length).toBe(4);
    grid.cells.forEach(function (row) {
      expect(row.length).toBe(4);
      row.forEach(function (cell) {
        expect(cell).toBeNull();
      });
    });
  });

  it("reports all cells as available on an empty grid", function () {
    var grid = new Grid(4);
    expect(grid.availableCells().length).toBe(16);
    expect(grid.cellsAvailable()).toBe(true);
  });

  it("inserts and removes a tile", function () {
    var grid = new Grid(4);
    var tile = new Tile({ x: 1, y: 2 }, 2);

    grid.insertTile(tile);
    expect(grid.cellContent({ x: 1, y: 2 })).toBe(tile);
    expect(grid.cellOccupied({ x: 1, y: 2 })).toBe(true);
    expect(grid.cellAvailable({ x: 1, y: 2 })).toBe(false);
    expect(grid.availableCells().length).toBe(15);

    grid.removeTile(tile);
    expect(grid.cellContent({ x: 1, y: 2 })).toBeNull();
    expect(grid.availableCells().length).toBe(16);
  });

  it("checks bounds correctly", function () {
    var grid = new Grid(4);
    expect(grid.withinBounds({ x: 0, y: 0 })).toBe(true);
    expect(grid.withinBounds({ x: 3, y: 3 })).toBe(true);
    expect(grid.withinBounds({ x: -1, y: 0 })).toBe(false);
    expect(grid.withinBounds({ x: 0, y: 4 })).toBe(false);
    expect(grid.withinBounds({ x: 4, y: 0 })).toBe(false);
  });

  it("returns null for out-of-bounds cellContent", function () {
    var grid = new Grid(4);
    expect(grid.cellContent({ x: -1, y: 0 })).toBeNull();
    expect(grid.cellContent({ x: 5, y: 5 })).toBeNull();
  });

  it("serializes and deserializes correctly", function () {
    var grid = new Grid(4);
    var tile = new Tile({ x: 2, y: 3 }, 8);
    grid.insertTile(tile);

    var state = grid.serialize();
    var restored = new Grid(state.size, state.cells);

    expect(restored.size).toBe(4);
    var restoredTile = restored.cellContent({ x: 2, y: 3 });
    expect(restoredTile).not.toBeNull();
    expect(restoredTile.value).toBe(8);
    expect(restoredTile.x).toBe(2);
    expect(restoredTile.y).toBe(3);
  });

  it("eachCell iterates over every cell", function () {
    var grid = new Grid(4);
    var count = 0;
    grid.eachCell(function () { count++; });
    expect(count).toBe(16);
  });

  it("randomAvailableCell returns a valid position", function () {
    var grid = new Grid(4);
    var cell = grid.randomAvailableCell();
    expect(cell).toBeDefined();
    expect(grid.withinBounds(cell)).toBe(true);
  });
});

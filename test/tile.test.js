describe("Tile", function () {
  it("creates a tile with position and default value", function () {
    var tile = new Tile({ x: 1, y: 2 });
    expect(tile.x).toBe(1);
    expect(tile.y).toBe(2);
    expect(tile.value).toBe(2);
    expect(tile.previousPosition).toBeNull();
    expect(tile.mergedFrom).toBeNull();
  });

  it("creates a tile with a custom value", function () {
    var tile = new Tile({ x: 0, y: 0 }, 4);
    expect(tile.value).toBe(4);
  });

  it("saves and updates position", function () {
    var tile = new Tile({ x: 1, y: 2 }, 2);

    tile.savePosition();
    expect(tile.previousPosition).toEqual({ x: 1, y: 2 });

    tile.updatePosition({ x: 3, y: 0 });
    expect(tile.x).toBe(3);
    expect(tile.y).toBe(0);
  });

  it("serializes correctly", function () {
    var tile = new Tile({ x: 2, y: 3 }, 16);
    var data = tile.serialize();
    expect(data).toEqual({
      position: { x: 2, y: 3 },
      value: 16
    });
  });
});

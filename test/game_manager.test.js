describe("GameManager", function () {
  // Minimal stubs so GameManager can be instantiated without a real DOM
  function FakeInputManager() {
    this.events = {};
  }
  FakeInputManager.prototype.on = function (event, cb) {
    this.events[event] = cb;
  };

  function FakeActuator() {}
  FakeActuator.prototype.actuate = function () {};
  FakeActuator.prototype.continueGame = function () {};

  function FakeStorageManager() {
    this.best = 0;
    this.state = null;
  }
  FakeStorageManager.prototype.getBestScore = function () { return this.best; };
  FakeStorageManager.prototype.setBestScore = function (s) { this.best = s; };
  FakeStorageManager.prototype.getGameState = function () { return this.state; };
  FakeStorageManager.prototype.setGameState = function (s) { this.state = s; };
  FakeStorageManager.prototype.clearGameState = function () { this.state = null; };

  function createGame() {
    return new GameManager(4, FakeInputManager, FakeActuator, FakeStorageManager);
  }

  it("initializes with a 4x4 grid", function () {
    var gm = createGame();
    expect(gm.grid.size).toBe(4);
  });

  it("starts with a score of 0", function () {
    var gm = createGame();
    expect(gm.score).toBe(0);
  });

  it("places start tiles on setup", function () {
    var gm = createGame();
    var occupied = 0;
    gm.grid.eachCell(function (x, y, tile) {
      if (tile) occupied++;
    });
    expect(occupied).toBe(gm.startTiles);
  });

  it("getVector returns correct direction vectors", function () {
    var gm = createGame();
    expect(gm.getVector(0)).toEqual({ x: 0, y: -1 }); // up
    expect(gm.getVector(1)).toEqual({ x: 1, y: 0 });  // right
    expect(gm.getVector(2)).toEqual({ x: 0, y: 1 });  // down
    expect(gm.getVector(3)).toEqual({ x: -1, y: 0 }); // left
  });

  it("buildTraversals reverses when moving right or down", function () {
    var gm = createGame();

    var tUp = gm.buildTraversals(gm.getVector(0));
    expect(tUp.x).toEqual([0, 1, 2, 3]);
    expect(tUp.y).toEqual([0, 1, 2, 3]);

    var tRight = gm.buildTraversals(gm.getVector(1));
    expect(tRight.x).toEqual([3, 2, 1, 0]);

    var tDown = gm.buildTraversals(gm.getVector(2));
    expect(tDown.y).toEqual([3, 2, 1, 0]);
  });

  it("serializes the game state", function () {
    var gm = createGame();
    var state = gm.serialize();
    expect(state).toHaveProperty("grid");
    expect(state).toHaveProperty("score");
    expect(state).toHaveProperty("over");
    expect(state).toHaveProperty("won");
    expect(state).toHaveProperty("keepPlaying");
  });

  it("movesAvailable returns true at start of game", function () {
    var gm = createGame();
    expect(gm.movesAvailable()).toBe(true);
  });

  it("positionsEqual compares two positions", function () {
    var gm = createGame();
    expect(gm.positionsEqual({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true);
    expect(gm.positionsEqual({ x: 1, y: 2 }, { x: 2, y: 1 })).toBe(false);
  });
});

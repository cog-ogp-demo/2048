const fs = require("fs");
const path = require("path");

// Indirect eval runs in the global scope, giving access to jsdom's window
const globalEval = eval;

// Load scripts in the same order as index.html
const scripts = [
  "js/bind_polyfill.js",
  "js/classlist_polyfill.js",
  "js/animframe_polyfill.js",
  "js/keyboard_input_manager.js",
  "js/html_actuator.js",
  "js/grid.js",
  "js/tile.js",
  "js/local_storage_manager.js",
  "js/game_manager.js"
];

scripts.forEach(function (script) {
  var code = fs.readFileSync(path.join(__dirname, "..", script), "utf8");
  globalEval(code);
});

function ColorManager(storageManager) {
  this.storageKey = "tileColors";
  this.storageManager = storageManager;

  this.tileValues = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, "super"];

  this.defaults = {
    "2":     { bg: "#eee4da", text: "#776e65" },
    "4":     { bg: "#ede0c8", text: "#776e65" },
    "8":     { bg: "#f2b179", text: "#f9f6f2" },
    "16":    { bg: "#f59563", text: "#f9f6f2" },
    "32":    { bg: "#f67c5f", text: "#f9f6f2" },
    "64":    { bg: "#f65e3b", text: "#f9f6f2" },
    "128":   { bg: "#edcf72", text: "#f9f6f2" },
    "256":   { bg: "#edcc61", text: "#f9f6f2" },
    "512":   { bg: "#edc850", text: "#f9f6f2" },
    "1024":  { bg: "#edc53f", text: "#f9f6f2" },
    "2048":  { bg: "#edc22e", text: "#f9f6f2" },
    "super": { bg: "#3c3a32", text: "#f9f6f2" }
  };

  this.colors = this.load();
  this.apply();
  this.buildUI();
}

ColorManager.prototype.load = function () {
  var saved = this.storageManager.storage.getItem(this.storageKey);
  if (saved) {
    try {
      var parsed = JSON.parse(saved);
      var colors = {};
      for (var key in this.defaults) {
        colors[key] = {
          bg: (parsed[key] && parsed[key].bg) || this.defaults[key].bg,
          text: (parsed[key] && parsed[key].text) || this.defaults[key].text
        };
      }
      return colors;
    } catch (e) {
      return this.copyDefaults();
    }
  }
  return this.copyDefaults();
};

ColorManager.prototype.copyDefaults = function () {
  var colors = {};
  for (var key in this.defaults) {
    colors[key] = { bg: this.defaults[key].bg, text: this.defaults[key].text };
  }
  return colors;
};

ColorManager.prototype.save = function () {
  this.storageManager.storage.setItem(this.storageKey, JSON.stringify(this.colors));
};

ColorManager.prototype.apply = function () {
  var root = document.documentElement;
  for (var i = 0; i < this.tileValues.length; i++) {
    var val = this.tileValues[i];
    root.style.setProperty("--tile-" + val + "-bg", this.colors[val].bg);
    root.style.setProperty("--tile-" + val + "-text", this.colors[val].text);
  }
};

ColorManager.prototype.reset = function () {
  this.colors = this.copyDefaults();
  this.save();
  this.apply();
  this.updateInputs();
};

ColorManager.prototype.buildUI = function () {
  var self = this;

  // Toggle button
  var toggleBtn = document.querySelector(".color-settings-toggle");
  var panel = document.querySelector(".color-settings-panel");
  if (!toggleBtn || !panel) return;

  toggleBtn.addEventListener("click", function (e) {
    e.preventDefault();
    panel.classList.toggle("open");
  });

  // Build color rows
  var grid = panel.querySelector(".color-settings-grid");

  for (var i = 0; i < this.tileValues.length; i++) {
    var val = this.tileValues[i];
    var row = document.createElement("div");
    row.className = "color-row";

    var label = document.createElement("span");
    label.className = "color-label";
    label.textContent = val === "super" ? "Super" : val;

    var preview = document.createElement("span");
    preview.className = "color-preview";
    preview.setAttribute("data-tile", val);
    preview.style.background = this.colors[val].bg;
    preview.style.color = this.colors[val].text;
    preview.textContent = val === "super" ? "S" : val;

    var bgWrap = document.createElement("label");
    bgWrap.className = "color-input-wrap";
    var bgLabel = document.createElement("span");
    bgLabel.textContent = "BG";
    var bgInput = document.createElement("input");
    bgInput.type = "color";
    bgInput.value = this.colors[val].bg;
    bgInput.setAttribute("data-tile", val);
    bgInput.setAttribute("data-prop", "bg");
    bgWrap.appendChild(bgLabel);
    bgWrap.appendChild(bgInput);

    var textWrap = document.createElement("label");
    textWrap.className = "color-input-wrap";
    var textLabel = document.createElement("span");
    textLabel.textContent = "Text";
    var textInput = document.createElement("input");
    textInput.type = "color";
    textInput.value = this.colors[val].text;
    textInput.setAttribute("data-tile", val);
    textInput.setAttribute("data-prop", "text");
    textWrap.appendChild(textLabel);
    textWrap.appendChild(textInput);

    row.appendChild(label);
    row.appendChild(preview);
    row.appendChild(bgWrap);
    row.appendChild(textWrap);
    grid.appendChild(row);

    bgInput.addEventListener("input", function () {
      var tile = this.getAttribute("data-tile");
      self.colors[tile].bg = this.value;
      self.apply();
      self.save();
      self.updatePreview(tile);
    });

    textInput.addEventListener("input", function () {
      var tile = this.getAttribute("data-tile");
      self.colors[tile].text = this.value;
      self.apply();
      self.save();
      self.updatePreview(tile);
    });
  }

  // Reset button
  var resetBtn = panel.querySelector(".color-reset-button");
  if (resetBtn) {
    resetBtn.addEventListener("click", function (e) {
      e.preventDefault();
      self.reset();
    });
  }
};

ColorManager.prototype.updatePreview = function (tile) {
  var preview = document.querySelector('.color-preview[data-tile="' + tile + '"]');
  if (preview) {
    preview.style.background = this.colors[tile].bg;
    preview.style.color = this.colors[tile].text;
  }
};

ColorManager.prototype.updateInputs = function () {
  for (var i = 0; i < this.tileValues.length; i++) {
    var val = this.tileValues[i];
    var bgInput = document.querySelector('input[data-tile="' + val + '"][data-prop="bg"]');
    var textInput = document.querySelector('input[data-tile="' + val + '"][data-prop="text"]');
    if (bgInput) bgInput.value = this.colors[val].bg;
    if (textInput) textInput.value = this.colors[val].text;
    this.updatePreview(val);
  }
};

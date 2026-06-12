// Wait till the browser is ready to render the game (avoids glitches)
window.requestAnimationFrame(function () {
  var storageManager = new LocalStorageManager();
  new ColorManager(storageManager);
  new GameManager(4, KeyboardInputManager, HTMLActuator, LocalStorageManager);
});

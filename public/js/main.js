(function () {
  var clips = document.querySelectorAll(".film-grid video");
  clips.forEach(function (video) {
    video.addEventListener("play", function () {
      clips.forEach(function (other) {
        if (other !== video) other.pause();
      });
    });
  });

  function track(target) {
    var payload = JSON.stringify({ target: target });
    if (navigator.sendBeacon) {
      var blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("click.php", blob)) return;
    }
    fetch("click.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(function () {});
  }

  document.querySelectorAll("[data-track]").forEach(function (el) {
    el.addEventListener("click", function () {
      track(el.getAttribute("data-track"));
    });
  });
})();

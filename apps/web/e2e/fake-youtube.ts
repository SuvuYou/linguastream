export const FAKE_IFRAME_API = `
(() => {
  const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  class Player {
    constructor(host, options) {
      this.options = options;
      this.base = (options.playerVars && options.playerVars.start) || 0;
      this.startedAt = null;
      this.rate = 1;
      const element = typeof host === "string" ? document.getElementById(host) : host;
      const frame = document.createElement("div");
      frame.setAttribute("data-fake-youtube", options.videoId || "");
      frame.style.cssText = "width:100%;height:100%;background:#000";
      element.replaceChildren(frame);
      setTimeout(() => options.events && options.events.onReady && options.events.onReady({ target: this }), 0);
    }
    emit(state) {
      const events = this.options.events || {};
      if (events.onStateChange) events.onStateChange({ data: state, target: this });
    }
    getCurrentTime() {
      return this.startedAt === null ? this.base : this.base + ((performance.now() - this.startedAt) / 1000) * this.rate;
    }
    playVideo() {
      if (this.startedAt !== null) return;
      this.startedAt = performance.now();
      this.emit(PlayerState.PLAYING);
    }
    pauseVideo() {
      this.base = this.getCurrentTime();
      this.startedAt = null;
      this.emit(PlayerState.PAUSED);
    }
    seekTo(seconds) {
      this.base = seconds;
      if (this.startedAt !== null) this.startedAt = performance.now();
    }
    getDuration() { return 768; }
    setPlaybackRate(rate) { this.base = this.getCurrentTime(); if (this.startedAt !== null) this.startedAt = performance.now(); this.rate = rate; }
    setVolume() {}
    mute() {}
    unMute() {}
    destroy() {}
    getVideoData() { return { title: "Fake video", author: "Fake channel" }; }
    loadModule() {}
    getOption() { return []; }
  }
  window.YT = { Player, PlayerState };
  if (typeof window.onYouTubeIframeAPIReady === "function") window.onYouTubeIframeAPIReady();
})();
`;

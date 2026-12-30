const STALL_MS = 8000;
const READY_MS = 20000;
const RETRY_STEP_MS = 10000;
const RETRY_MAX_MS = 30000;

const TEXT = {
  ko: { title: '어디로든문', open: '문 열기', close: '문 닫기', place: (cam) => `${cam.cityKo}, ${cam.countryKo}` },
  en: { title: 'Anywhere Door', open: 'Open the door', close: 'Close', place: (cam) => `${cam.cityEn}, ${cam.countryEn}` },
};
const language = navigator.language.toLowerCase().startsWith('ko') ? 'ko' : 'en';
const text = TEXT[language];

const room = document.querySelector('.room');
const view = document.querySelector('.view');
const frame = document.querySelector('.frame');
const door = document.querySelector('.door');
const closeButton = document.querySelector('.close');
const place = document.querySelector('.place');

const failed = new Set();
let cams = [];
let current = null;
let lastShown = null;
let player = null;
let preparing = null;
let nextTimer = 0;
let failedRounds = 0;
let needsGesture = false;
let soundBlocked = false;

const isOpen = () => room.dataset.door === 'open';
const isLive = () => room.dataset.scene === 'live';
const retryDelay = (attempt) => Math.min(attempt * RETRY_STEP_MS, RETRY_MAX_MS);

function setScene(scene) {
  room.dataset.scene = scene;
  frame.setAttribute('aria-busy', String(scene === 'loading'));
  place.textContent = scene === 'live' ? text.place(current) : '';
}

function pickNext() {
  const usable = cams.filter((cam) => !failed.has(cam));
  const unseen = usable.filter((cam) => cam !== lastShown && cam !== current);
  const pool = unseen.length > 0 ? unseen : usable;
  return pool[Math.floor(Math.random() * pool.length)];
}

function showNext() {
  const next = pickNext();
  if (!next) return restAfterFailedRound();
  current = next;
  needsGesture = false;
  setScene('loading');
  if (soundBlocked) player.mute();
  else player.unMute();
  player.loadVideoById(current.videoId);
  watchForStall();
}

function stopPlayback() {
  player?.mute();
  player?.stopVideo();
}

function restAfterFailedRound() {
  clearTimeout(nextTimer);
  current = null;
  failed.clear();
  failedRounds += 1;
  setScene('loading');
  player.stopVideo();
  nextTimer = setTimeout(showNext, retryDelay(failedRounds));
}

function skipCurrent() {
  failed.add(current);
  showNext();
}

function watchForStall() {
  clearTimeout(nextTimer);
  nextTimer = setTimeout(() => {
    if (!document.hidden && !needsGesture) skipCurrent();
  }, STALL_MS);
}

function waitForGesture() {
  clearTimeout(nextTimer);
  needsGesture = true;
}

function resumeOnGesture() {
  if (!needsGesture) return;
  needsGesture = false;
  player.playVideo();
  watchForStall();
}

function playWithoutSound() {
  if (soundBlocked) return waitForGesture();
  soundBlocked = true;
  player.mute();
  player.playVideo();
  watchForStall();
}

function onPlaying() {
  clearTimeout(nextTimer);
  needsGesture = false;
  failedRounds = 0;
  if (failed.size >= cams.length - 1) failed.clear();
  lastShown = current;
  setScene('live');
}

function onPaused() {
  if (isLive() && !document.hidden) waitForGesture();
  else watchForStall();
}

function onStateChange({ data: state }) {
  const { PLAYING, PAUSED, ENDED } = YT.PlayerState;
  if (state === PLAYING) return onPlaying();
  if (state === PAUSED) return onPaused();
  if (state === ENDED) return skipCurrent();
  if (!needsGesture) watchForStall();
}

function onStateChangeWhileClosed({ data: state }) {
  const { PLAYING, BUFFERING } = YT.PlayerState;
  if (state === PLAYING || state === BUFFERING) stopPlayback();
}

function forCurrentCam(handler) {
  return (event) => {
    const videoId = event.target.getVideoData?.()?.video_id;
    if (!current || !videoId || videoId !== current.videoId) return;
    handler(event);
  };
}

function openDoor() {
  room.dataset.door = 'open';
  view.inert = false;
  door.inert = true;
  closeButton.focus({ preventScroll: true });
  soundBlocked = false;
  if (player) showNext();
  else preparing ??= preparePlayer();
}

function closeDoor() {
  room.dataset.door = 'closed';
  door.inert = false;
  view.inert = true;
  door.focus({ preventScroll: true });
  clearTimeout(nextTimer);
  current = null;
  needsGesture = false;
  setScene('loading');
  stopPlayback();
}

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve();
  window.YT = undefined;
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const giveUp = (reason) => {
      clearTimeout(readyTimer);
      script.remove();
      document.getElementById('www-widgetapi-script')?.remove();
      reject(new Error(reason));
    };
    const readyTimer = setTimeout(() => giveUp('YouTube API is not ready'), READY_MS);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(readyTimer);
      resolve();
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => giveUp('YouTube API failed to load');
    document.head.append(script);
  });
}

async function loadCams() {
  const response = await fetch('data/cams.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`cams.json ${response.status}`);
  const list = await response.json();
  if (list.length === 0) throw new Error('cams.json is empty');
  return list;
}

function createPlayer() {
  return new Promise((resolve, reject) => {
    const mount = document.createElement('div');
    frame.replaceChildren(mount);
    const instance = new YT.Player(mount, {
      width: '100%',
      height: '100%',
      playerVars: {
        controls: 0,
        playsinline: 1,
        rel: 0,
        iv_load_policy: 3,
        disablekb: 1,
        fs: 0,
        origin: location.origin,
      },
      events: {
        onReady: () => {
          clearTimeout(readyTimer);
          resolve(instance);
        },
        onStateChange: (event) => (isOpen() ? forCurrentCam(onStateChange) : onStateChangeWhileClosed)(event),
        onError: forCurrentCam(skipCurrent),
        onAutoplayBlocked: forCurrentCam(playWithoutSound),
      },
    });
    const readyTimer = setTimeout(() => {
      instance.destroy();
      reject(new Error('player is not ready'));
    }, READY_MS);
  });
}

async function untilSuccess(task) {
  let lastReason = null;
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      if (error.message !== lastReason) console.error(error);
      lastReason = error.message;
      await new Promise((resolve) => setTimeout(resolve, retryDelay(attempt)));
    }
  }
}

async function preparePlayer() {
  [cams] = await Promise.all([camsLoaded, untilSuccess(loadYouTubeApi)]);
  player = await untilSuccess(createPlayer);
  if (isOpen()) showNext();
}

const camsLoaded = untilSuccess(loadCams);
document.documentElement.lang = language;
document.title = text.title;
door.setAttribute('aria-label', text.open);
closeButton.firstElementChild.textContent = text.close;
door.addEventListener('click', openDoor);
room.addEventListener('click', resumeOnGesture);
closeButton.addEventListener('click', closeDoor);
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !current || needsGesture) return;
  if (player.getPlayerState() === YT.PlayerState.PLAYING) return;
  player.playVideo();
  watchForStall();
});

const STALL_MS = 8000;

const TEXT = {
  ko: { title: '어디로든문', open: '문 열기', close: '문 닫기', place: (cam) => `${cam.cityKo}, ${cam.countryKo}` },
  en: { title: 'Anywhere Door', open: 'Open the door', close: 'Close', place: (cam) => `${cam.cityEn}, ${cam.countryEn}` },
};
const language = navigator.language.toLowerCase().startsWith('ko') ? 'ko' : 'en';
const text = TEXT[language];

const room = document.querySelector('.room');
const view = document.querySelector('.view');
const door = document.querySelector('.door');
const closeButton = document.querySelector('.close');
const place = document.querySelector('.place');

const failed = new Set();
let cams = [];
let current = null;
let player = null;
let stallTimer = 0;
let needsGesture = false;
let soundBlocked = false;

const isOpen = () => room.dataset.door === 'open';

function pickNext() {
  const others = cams.filter((cam) => cam !== current);
  const usable = others.filter((cam) => !failed.has(cam));
  if (usable.length === 0) failed.clear();
  const pool = usable.length > 0 ? usable : others;
  return pool[Math.floor(Math.random() * pool.length)];
}

function showNext() {
  current = pickNext();
  needsGesture = false;
  room.dataset.scene = 'loading';
  player.mute();
  player.loadVideoById(current.videoId);
  watchForStall();
}

function skipCurrent() {
  failed.add(current);
  showNext();
}

function watchForStall() {
  clearTimeout(stallTimer);
  stallTimer = setTimeout(() => {
    if (!document.hidden && !needsGesture) skipCurrent();
  }, STALL_MS);
}

function playWithoutSound() {
  soundBlocked = true;
  player.mute();
  player.playVideo();
}

function onPlaying() {
  clearTimeout(stallTimer);
  needsGesture = false;
  place.textContent = text.place(current);
  room.dataset.scene = 'live';
  if (isOpen() && !soundBlocked) player.unMute();
}

function onStateChange({ data: state }) {
  const { PLAYING, PAUSED, ENDED } = YT.PlayerState;
  if (state === PLAYING) return onPlaying();
  if (state === ENDED) return skipCurrent();
  if (state === PAUSED && isOpen()) playWithoutSound();
  watchForStall();
}

function onAutoplayBlocked() {
  if (isOpen()) playWithoutSound();
  else needsGesture = true;
}

function openDoor() {
  room.dataset.door = 'open';
  view.inert = false;
  door.inert = true;
  closeButton.focus({ preventScroll: true });
  soundBlocked = false;
  if (!player) return;
  player.unMute();
  if (needsGesture) {
    needsGesture = false;
    player.playVideo();
    watchForStall();
  }
}

function closeDoor() {
  room.dataset.door = 'closed';
  door.inert = false;
  view.inert = true;
  door.focus({ preventScroll: true });
  if (player) showNext();
}

function loadYouTubeApi() {
  return new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = reject;
    document.head.append(script);
  });
}

async function loadCams() {
  const response = await fetch('data/cams.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`cams.json ${response.status}`);
  return response.json();
}

function createPlayer() {
  const instance = new YT.Player('player', {
    width: '100%',
    height: '100%',
    playerVars: {
      autoplay: 1,
      mute: 1,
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
        player = instance;
        showNext();
      },
      onStateChange,
      onError: skipCurrent,
      onAutoplayBlocked,
    },
  });
}

async function start() {
  try {
    [cams] = await Promise.all([loadCams(), loadYouTubeApi()]);
  } catch {
    setTimeout(start, STALL_MS);
    return;
  }
  createPlayer();
}

document.documentElement.lang = language;
document.title = text.title;
door.setAttribute('aria-label', text.open);
closeButton.firstElementChild.textContent = text.close;
door.addEventListener('click', openDoor);
closeButton.addEventListener('click', closeDoor);
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !player || needsGesture) return;
  if (player.getPlayerState() === YT.PlayerState.PLAYING) return;
  player.playVideo();
  watchForStall();
});
start();

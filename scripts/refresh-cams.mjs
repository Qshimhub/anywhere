#!/usr/bin/env node
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const CAMS_FILE = fileURLToPath(new URL('../data/cams.json', import.meta.url));
const CONCURRENCY = 4;
const ATTEMPTS = 2;
const TIMEOUT_MS = 8000;
const KEPT_WARNING_RATIO = 0.3;
const HEADERS = {
  'user-agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9',
  cookie: 'SOCS=CAI',
};

const HELP = `data/cams.json 의 유튜브 라이브 ID를 점검하고, 끝난 방송만 새 ID로 바꿉니다.

사용법: node scripts/refresh-cams.mjs [옵션]

  --dry-run  점검만 하고 파일은 바꾸지 않습니다.
  --json     결과를 JSON으로 출력합니다.
  --help     이 도움말을 보여줍니다.

캠마다 이렇게 처리합니다.
  live      지금 ID가 방송 중이고 임베드도 됩니다. 그대로 둡니다.
  replaced  지금 방송이 끝나, 같은 채널에서 제목에 titleMatch 가 들어간 방송으로 바꿉니다.
            영상 주인이 channelUrl 과 다르거나 목록에 이미 있는 영상은 쓰지 않습니다.
  kept      확인에 실패했거나 쓸 수 있는 방송을 찾지 못했습니다. 기존 ID를 그대로 둡니다.

요약의 failedCount 는 kept 중 일시 오류(네트워크, 차단, 해석 실패)로 확인하지 못한 캠 수입니다.
kept 가 전체의 30% 이상이면 warning 을 채우고 stderr 에도 경고를 냅니다.

종료 코드
  0  방송 중인 캠을 하나 이상 확인했습니다.
  1  하나도 확인하지 못했거나 실행에 실패했습니다. 파일은 바꾸지 않습니다.
  2  옵션이 잘못됐습니다.`;

async function request(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
      return { status: response.status, body: await response.text() };
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
    }
  }
}

const watchUrl = (videoId) => `https://www.youtube.com/watch?v=${videoId}`;

async function fetchPage(url) {
  const { status, body } = await request(url);
  if (status !== 200) throw new Error(`HTTP ${status}`);
  return body;
}

async function findOwner(videoId) {
  const query = new URLSearchParams({ format: 'json', url: watchUrl(videoId) });
  const { status, body } = await request(`https://www.youtube.com/oembed?${query}`);
  if (status === 429 || status >= 500) throw new Error(`oEmbed HTTP ${status}`);
  return status === 200 ? JSON.parse(body).author_url : null;
}

function parsePlayerResponse(html) {
  const json = html.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var |<\/script>)/s)?.[1];
  return json ? JSON.parse(json) : null;
}

async function toLiveVideo({ videoDetails, microformat, playabilityStatus }) {
  const status = playabilityStatus?.status;
  if (!status) throw new Error('unreadable player response');
  if (status === 'LOGIN_REQUIRED') throw new Error('YouTube asked to sign in');
  if (status !== 'OK') return null;
  const details = microformat?.playerMicroformatRenderer;
  if (!videoDetails || !details) throw new Error('unreadable player response');
  if (details.liveBroadcastDetails?.isLiveNow !== true) return null;
  const ownerUrl = await findOwner(videoDetails.videoId);
  return ownerUrl && { videoId: videoDetails.videoId, title: videoDetails.title, ownerUrl };
}

async function inspectVideo(videoId) {
  const response = parsePlayerResponse(await fetchPage(watchUrl(videoId)));
  if (!response) throw new Error('unreadable watch page');
  const isPrivate = response.playabilityStatus?.status === 'LOGIN_REQUIRED' && !(await findOwner(videoId));
  if (isPrivate) return null;
  return toLiveVideo(response);
}

async function inspectFeatured(channelUrl) {
  const response = parsePlayerResponse(await fetchPage(`${channelUrl}/live`));
  return response && toLiveVideo(response);
}

async function listStreamIds(channelUrl) {
  const body = await fetchPage(`${channelUrl}/streams`);
  return [...new Set([...body.matchAll(/"(?:videoId|contentId)":"([\w-]{11})"/g)].map(([, id]) => id))];
}

async function findReplacement({ channelUrl, titleMatch }, usedIds) {
  const claim = (video) => {
    const accepted =
      video &&
      !usedIds.has(video.videoId) &&
      video.ownerUrl.toLowerCase() === channelUrl.toLowerCase() &&
      video.title.toLowerCase().includes(titleMatch.toLowerCase());
    if (accepted) usedIds.add(video.videoId);
    return accepted;
  };
  const featured = await inspectFeatured(channelUrl);
  if (claim(featured)) return featured;
  for (const id of await listStreamIds(channelUrl)) {
    if (usedIds.has(id) || id === featured?.videoId) continue;
    const video = await inspectVideo(id);
    if (claim(video)) return video;
  }
  return null;
}

async function refresh(cam, usedIds) {
  const result = { id: cam.id, videoId: cam.videoId };
  try {
    if (await inspectVideo(cam.videoId)) return { ...result, status: 'live' };
    const replacement = await findReplacement(cam, usedIds);
    if (!replacement) return { ...result, status: 'kept', failed: false, reason: 'no matching live stream' };
    return { ...result, status: 'replaced', videoId: replacement.videoId, previousVideoId: cam.videoId };
  } catch (error) {
    return { ...result, status: 'kept', failed: true, reason: error.cause?.code ?? error.message };
  }
}

async function mapInParallel(items, worker) {
  const results = [];
  const queue = items.entries();
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (const [index, item] of queue) results[index] = await worker(item);
    }),
  );
  return results;
}

async function saveCams(cams) {
  const draft = `${CAMS_FILE}.tmp`;
  await writeFile(draft, `${JSON.stringify(cams, null, 2)}\n`);
  await rename(draft, CAMS_FILE);
}

function readOptions() {
  try {
    return parseArgs({
      options: {
        'dry-run': { type: 'boolean', default: false },
        json: { type: 'boolean', default: false },
        help: { type: 'boolean', default: false },
      },
    }).values;
  } catch (error) {
    console.error(`${error.message}\n--help 로 쓸 수 있는 옵션을 확인하세요.`);
    process.exit(2);
  }
}

const options = readOptions();
if (options.help) {
  console.log(HELP);
  process.exit(0);
}

const cams = JSON.parse(await readFile(CAMS_FILE, 'utf8'));
const usedIds = new Set(cams.map((cam) => cam.videoId));
const results = await mapInParallel(cams, (cam) => refresh(cam, usedIds));
const count = (status) => results.filter((result) => result.status === status).length;
const summary = {
  total: cams.length,
  live: count('live'),
  replaced: count('replaced'),
  kept: count('kept'),
  failedCount: results.filter((result) => result.failed).length,
};
const warning =
  summary.kept >= summary.total * KEPT_WARNING_RATIO
    ? `경고: 전체 ${summary.total}개 중 ${summary.kept}개를 확인하거나 교체하지 못했습니다(일시 오류 ${summary.failedCount}개).`
    : null;
const written = !options['dry-run'] && summary.replaced > 0;

if (written) await saveCams(cams.map((cam, index) => ({ ...cam, videoId: results[index].videoId })));

if (options.json) {
  console.log(JSON.stringify({ dryRun: options['dry-run'], written, summary, warning, results }, null, 2));
} else {
  for (const { id, status, videoId, previousVideoId, reason } of results) {
    console.log([status.padEnd(8), id.padEnd(16), previousVideoId && `${previousVideoId} ->`, videoId, reason].filter(Boolean).join(' '));
  }
  console.log(`전체 ${summary.total} / 방송 중 ${summary.live} / 교체 ${summary.replaced} / 유지 ${summary.kept} / 확인 실패 ${summary.failedCount}${written ? ' / 저장함' : ''}`);
}

if (warning) console.error(warning);
if (summary.live + summary.replaced === 0) {
  console.error('방송 중인 캠을 하나도 확인하지 못했습니다. 네트워크나 유튜브 차단 여부를 확인하세요. 기존 ID는 그대로입니다.');
  process.exitCode = 1;
}

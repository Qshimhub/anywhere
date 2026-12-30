#!/usr/bin/env node
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const CAMS_FILE = fileURLToPath(new URL('../data/cams.json', import.meta.url));
const API_ROOT = 'https://www.googleapis.com/youtube/v3';
const API_KEY = process.env.YOUTUBE_API_KEY;
const IDS_PER_CALL = 50;
const SEARCH_RESULTS = 50;
const ATTEMPTS = 2;
const TIMEOUT_MS = 8000;
const MAX_SEARCH_CALLS = 50;
const MAX_RUN_MS = 12 * 60 * 1000;
const MAX_NETWORK_ERRORS_IN_A_ROW = 5;
const QUOTA_REASONS = ['quotaExceeded', 'dailyLimitExceeded'];
const KEPT_WARNING_RATIO = 0.3;

const HELP = `data/cams.json 의 유튜브 라이브 ID를 공식 YouTube Data API v3 로 점검하고, 끝난 방송만 새 ID로 바꿉니다.

사용법: YOUTUBE_API_KEY=발급받은_키 node scripts/refresh-cams.mjs [옵션]

  --dry-run  점검만 하고 파일은 바꾸지 않습니다.
  --json     결과를 JSON으로 출력합니다.
  --help     이 도움말을 보여줍니다. API 키 없이도 됩니다.

캠마다 이렇게 처리합니다.
  live      지금 ID가 channelId 채널의 공개 방송이고 임베드도 됩니다. 그대로 둡니다.
  replaced  지금 방송이 끝나, 같은 채널에서 제목에 titleMatch 가 들어간 방송으로 바꿉니다.
            목록에 이미 있는 영상은 쓰지 않습니다.
  kept      확인에 실패했거나 쓸 수 있는 방송을 찾지 못했습니다. 기존 ID를 그대로 둡니다.

요약의 failedCount 는 kept 중 일시 오류(네트워크, 서버 오류, 할당량 초과)나 아래 중단 조건으로 확인하지 못한 캠 수입니다.
kept 가 전체의 30% 이상이면 warning 을 채우고 stderr 에도 경고를 냅니다.

API 사용량(무료 기본 한도)
  videos.list  목록 점검에 ${IDS_PER_CALL}개당 1회, 끝난 캠의 채널마다 최대 1회. 하루 10,000유닛 중 1회에 1유닛을 씁니다.
  search.list  끝난 캠의 채널마다 1회. 하루 100회까지 되므로 재시도를 포함해 실행당 ${MAX_SEARCH_CALLS}회로 제한합니다.

중단 조건
  아래 중 하나가 되면 API 요청을 멈춥니다. 이미 찾은 교체는 저장하고, 나머지는 kept 로 둡니다.
  search.list ${MAX_SEARCH_CALLS}회 소진, 할당량 초과 응답, 실행 ${MAX_RUN_MS / 60000}분 경과, 네트워크 오류 연속 ${MAX_NETWORK_ERRORS_IN_A_ROW}회

종료 코드
  0  방송 중인 캠을 하나 이상 확인했습니다.
  1  하나도 확인하지 못했거나 실행에 실패했습니다. 파일은 바꾸지 않습니다.
  2  옵션이 잘못됐거나 YOUTUBE_API_KEY 가 없습니다.`;

const KEY_GUIDE = `YOUTUBE_API_KEY 가 없어 실행하지 않았습니다.

키 발급(무료)
  1. https://console.cloud.google.com 에서 프로젝트를 만듭니다.
  2. "API 및 서비스 > 라이브러리"에서 YouTube Data API v3 를 사용 설정합니다.
  3. "API 및 서비스 > 사용자 인증 정보"에서 API 키를 만들고, 이 API만 쓰도록 제한합니다.

키 설정
  내 컴퓨터       YOUTUBE_API_KEY=발급받은_키 node scripts/refresh-cams.mjs --dry-run
  GitHub Actions  저장소 Settings > Secrets and variables > Actions 에 YOUTUBE_API_KEY 로 등록`;

const deadline = Date.now() + MAX_RUN_MS;
let searchCalls = 0;
let networkErrorsInARow = 0;
let stopReason = '';

function findStopReason(resource) {
  if (Date.now() >= deadline) return `stopped: ran for ${MAX_RUN_MS / 60000} minutes`;
  if (networkErrorsInARow >= MAX_NETWORK_ERRORS_IN_A_ROW) return `stopped: ${networkErrorsInARow} network errors in a row`;
  if (resource === 'search' && searchCalls >= MAX_SEARCH_CALLS) return `stopped: ${MAX_SEARCH_CALLS} search.list calls used`;
  return '';
}

async function request(resource, params) {
  const url = `${API_ROOT}/${resource}?${new URLSearchParams(params)}`;
  for (let attempt = 1; ; attempt += 1) {
    stopReason ||= findStopReason(resource);
    if (stopReason) throw new Error(stopReason);
    if (resource === 'search') searchCalls += 1;
    try {
      const response = await fetch(url, { headers: { 'x-goog-api-key': API_KEY }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      const body = await response.text();
      networkErrorsInARow = 0;
      return { status: response.status, body };
    } catch (error) {
      networkErrorsInARow += 1;
      if (attempt === ATTEMPTS) throw error;
    }
  }
}

function readErrorReason(body) {
  try {
    return JSON.parse(body).error.errors[0].reason;
  } catch {
    return '';
  }
}

async function callApi(resource, params) {
  const { status, body } = await request(resource, params);
  if (status !== 200) {
    const reason = readErrorReason(body);
    if (QUOTA_REASONS.includes(reason)) stopReason = `stopped: ${reason}`;
    throw new Error(`${resource} HTTP ${status} ${reason}`.trim());
  }
  return JSON.parse(body).items;
}

async function fetchVideos(ids) {
  const videos = new Map();
  for (let start = 0; start < ids.length; start += IDS_PER_CALL) {
    const batch = ids.slice(start, start + IDS_PER_CALL);
    const items = await callApi('videos', { part: 'snippet,status,liveStreamingDetails', id: batch.join() });
    for (const item of items) videos.set(item.id, item);
  }
  return videos;
}

async function searchLiveIds(channelId) {
  const items = await callApi('search', {
    part: 'snippet',
    channelId,
    eventType: 'live',
    type: 'video',
    maxResults: SEARCH_RESULTS,
  });
  return items.map((item) => item.id.videoId);
}

function isPlayable(video, channelId) {
  return (
    video?.status.embeddable === true &&
    video.status.privacyStatus === 'public' &&
    video.snippet.liveBroadcastContent === 'live' &&
    Boolean(video.liveStreamingDetails?.actualStartTime) &&
    !video.liveStreamingDetails.actualEndTime &&
    video.snippet.channelId === channelId
  );
}

async function fetchPlayableStreams(channelId) {
  const ids = await searchLiveIds(channelId);
  const videos = await fetchVideos(ids);
  return ids.map((id) => videos.get(id)).filter((video) => isPlayable(video, channelId));
}

const streamsByChannel = new Map();

function getPlayableStreams(channelId) {
  if (!streamsByChannel.has(channelId)) streamsByChannel.set(channelId, fetchPlayableStreams(channelId));
  return streamsByChannel.get(channelId);
}

async function findReplacementId({ channelId, titleMatch }, usedIds) {
  const streams = await getPlayableStreams(channelId);
  const hasTitle = (video) => video.snippet.title.toLowerCase().includes(titleMatch.toLowerCase());
  return streams.find((video) => !usedIds.has(video.id) && hasTitle(video))?.id;
}

const keepAfterError = ({ id, videoId }, error) => ({
  id,
  videoId,
  status: 'kept',
  failed: true,
  reason: error.cause?.code ?? error.message,
});

async function replaceEnded(cam, usedIds) {
  const { id, videoId } = cam;
  try {
    const replacementId = await findReplacementId(cam, usedIds);
    if (!replacementId) return { id, videoId, status: 'kept', failed: false, reason: 'no matching live stream' };
    usedIds.add(replacementId);
    return { id, videoId: replacementId, status: 'replaced', previousVideoId: videoId };
  } catch (error) {
    return keepAfterError(cam, error);
  }
}

async function refreshAll(cams) {
  const usedIds = new Set(cams.map((cam) => cam.videoId));
  let videos;
  try {
    videos = await fetchVideos([...usedIds]);
  } catch (error) {
    return cams.map((cam) => keepAfterError(cam, error));
  }
  const results = [];
  for (const cam of cams) {
    const { id, videoId } = cam;
    results.push(isPlayable(videos.get(videoId), cam.channelId) ? { id, videoId, status: 'live' } : await replaceEnded(cam, usedIds));
  }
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

if (!API_KEY) {
  console.error(KEY_GUIDE);
  process.exit(2);
}

const cams = JSON.parse(await readFile(CAMS_FILE, 'utf8'));
const results = await refreshAll(cams);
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
  console.error('방송 중인 캠을 하나도 확인하지 못했습니다. 위 사유를 보고 API 키, 할당량, 네트워크를 확인하세요. 기존 ID는 그대로입니다.');
  process.exitCode = 1;
}

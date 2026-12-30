#!/usr/bin/env node
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const CAMS_FILE = fileURLToPath(new URL('../data/cams.json', import.meta.url));
const CONCURRENCY = 4;
const ATTEMPTS = 2;
const TIMEOUT_MS = 8000;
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
  replaced  지금 ID를 쓸 수 없어, 같은 채널에서 제목에 titleMatch 가 들어간 방송으로 바꿉니다.
  kept      쓸 수 있는 방송을 찾지 못했습니다. 기존 ID를 그대로 둡니다.

종료 코드
  0  방송 중인 캠을 하나 이상 확인했습니다.
  1  하나도 확인하지 못했거나 실행에 실패했습니다. 파일은 바꾸지 않습니다.
  2  옵션이 잘못됐습니다.`;

async function request(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
      return { ok: response.ok, body: await response.text() };
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
    }
  }
}

const watchUrl = (videoId) => `https://www.youtube.com/watch?v=${videoId}`;

function parseVideo(html) {
  const json = html.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var |<\/script>)/s)?.[1];
  if (!json) return null;
  const { videoDetails, microformat, playabilityStatus } = JSON.parse(json);
  if (!videoDetails) return null;
  return {
    videoId: videoDetails.videoId,
    title: videoDetails.title,
    isPlayingLive:
      playabilityStatus.status === 'OK' &&
      microformat?.playerMicroformatRenderer?.liveBroadcastDetails?.isLiveNow === true,
  };
}

async function isEmbeddable(videoId) {
  const query = new URLSearchParams({ format: 'json', url: watchUrl(videoId) });
  return (await request(`https://www.youtube.com/oembed?${query}`)).ok;
}

async function inspect(url) {
  const video = parseVideo((await request(url)).body);
  return video?.isPlayingLive && (await isEmbeddable(video.videoId)) ? video : null;
}

async function listStreamIds(channelUrl) {
  const { body } = await request(`${channelUrl}/streams`);
  return [...new Set([...body.matchAll(/"(?:videoId|contentId)":"([\w-]{11})"/g)].map(([, id]) => id))];
}

async function findReplacement({ channelUrl, titleMatch, videoId }) {
  const matches = (video) => video?.title.toLowerCase().includes(titleMatch.toLowerCase());
  const featured = await inspect(`${channelUrl}/live`);
  if (matches(featured)) return featured;
  for (const id of await listStreamIds(channelUrl)) {
    if (id === videoId || id === featured?.videoId) continue;
    const video = await inspect(watchUrl(id));
    if (matches(video)) return video;
  }
  return null;
}

async function refresh(cam) {
  const result = { id: cam.id, videoId: cam.videoId };
  try {
    if (await inspect(watchUrl(cam.videoId))) return { ...result, status: 'live' };
    const replacement = await findReplacement(cam);
    if (!replacement) return { ...result, status: 'kept', reason: 'no matching live stream' };
    return { ...result, status: 'replaced', videoId: replacement.videoId, previousVideoId: cam.videoId };
  } catch (error) {
    return { ...result, status: 'kept', reason: error.cause?.code ?? error.message };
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
const results = await mapInParallel(cams, refresh);
const count = (status) => results.filter((result) => result.status === status).length;
const summary = { total: cams.length, live: count('live'), replaced: count('replaced'), kept: count('kept') };
const written = !options['dry-run'] && summary.replaced > 0;

if (written) await saveCams(cams.map((cam, index) => ({ ...cam, videoId: results[index].videoId })));

if (options.json) {
  console.log(JSON.stringify({ dryRun: options['dry-run'], written, summary, results }, null, 2));
} else {
  for (const { id, status, videoId, previousVideoId, reason } of results) {
    console.log([status.padEnd(8), id.padEnd(16), previousVideoId && `${previousVideoId} ->`, videoId, reason].filter(Boolean).join(' '));
  }
  console.log(`전체 ${summary.total} / 방송 중 ${summary.live} / 교체 ${summary.replaced} / 유지 ${summary.kept}${written ? ' / 저장함' : ''}`);
}

if (summary.live + summary.replaced === 0) {
  console.error('방송 중인 캠을 하나도 확인하지 못했습니다. 네트워크나 유튜브 차단 여부를 확인하세요. 기존 ID는 그대로입니다.');
  process.exitCode = 1;
}

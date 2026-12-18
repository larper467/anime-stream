import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/anilist.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function createClient(fetchMock) {
  const testModule = { exports: {} };
  const context = {
    exports: testModule.exports,
    module: testModule,
    fetch: fetchMock,
    AbortSignal,
    DOMException,
    setTimeout,
    clearTimeout,
    Date,
  };
  vm.runInNewContext(compiled, context, { filename: "anilist.js" });
  return testModule.exports;
}

function response(data, { status = 200, retryAfter = null } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => name.toLowerCase() === "retry-after" ? retryAfter : null },
    json: async () => data,
  };
}

const anime = {
  id: 21,
  title: { romaji: "Kimi no Na wa.", english: "Your Name", native: "君の名は。" },
  coverImage: { extraLarge: "https://img.example/cover.jpg", large: "https://img.example/cover-small.jpg" },
  genres: ["Drama", "Romance"],
  averageScore: 88,
  popularity: 123,
  episodes: null,
  format: "MOVIE",
  status: "FINISHED",
  startDate: { year: 2016 },
  studios: { nodes: [{ name: "CoMix Wave Films" }] },
};

function pageResponse(media = [anime], page = 1, hasNextPage = false) {
  return { data: { Page: { pageInfo: { currentPage: page, perPage: 24, hasNextPage }, media } } };
}

test("broad browse sends no optional filter and normalizes real media", async () => {
  let request;
  const client = createClient(async (_url, init) => {
    request = JSON.parse(init.body);
    return response(pageResponse([anime, anime, { id: null }], 1, true));
  });

  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24, sort: ["POPULARITY_DESC"] })));
  const variables = request.variables;
  assert.equal(variables.page, 1);
  assert.equal(variables.perPage, 24);
  assert.deepEqual(variables.sort, ["POPULARITY_DESC"]);
  for (const filter of ["search", "genre", "format", "status", "season", "seasonYear", "studios", "minScore"]) {
    assert.equal(Object.hasOwn(variables, filter), false);
  }
  assert.equal(request.query.includes("pageInfo { currentPage perPage hasNextPage }"), true);
  assert.equal(request.query.includes("pageInfo { page perPage hasNextPage }"), false);
  assert.equal(request.query.includes("studios_in: $studios"), true);
  assert.equal(result.pageInfo.hasNextPage, true);
  assert.equal(result.media.length, 1);
  assert.equal(result.media[0].id, 21);
  assert.equal(client.animeTitle(result.media[0]), "Your Name");
  assert.equal(result.media[0].episodes, null);
});

test("genre-only Action and trimmed title search become provider filters", async () => {
  const requests = [];
  const client = createClient(async (_url, init) => {
    requests.push(JSON.parse(init.body));
    return response(pageResponse());
  });

  await client.fetchMediaList({ page: 1, perPage: 24, genre: "Action", sort: ["POPULARITY_DESC"] });
  await client.fetchMediaList({ page: 1, perPage: 12, search: "  Your Name  ", sort: ["SEARCH_MATCH"] });
  assert.equal(requests[0].variables.genre, "Action");
  assert.equal(requests[0].variables.search, undefined);
  assert.equal(requests[1].variables.search, "Your Name");
  assert.deepEqual(requests[1].variables.sort, ["SEARCH_MATCH"]);
});

test("combined filters and page info pass through, while page-specific cache keys stay distinct", async () => {
  const requests = [];
  const client = createClient(async (_url, init) => {
    const body = JSON.parse(init.body);
    requests.push(body);
    return response(pageResponse([anime], body.variables.page, body.variables.page === 1));
  });
  const filters = {
    perPage: 24,
    genre: "Action",
    format: "TV",
    status: "RELEASING",
    season: "WINTER",
    year: "2025",
    studios: [569],
    minScore: 80,
    sort: ["SCORE_DESC"],
  };

  const first = JSON.parse(JSON.stringify(await client.fetchMediaList({ ...filters, page: 1 })));
  const cached = JSON.parse(JSON.stringify(await client.fetchMediaList({ ...filters, page: 1 })));
  const second = JSON.parse(JSON.stringify(await client.fetchMediaList({ ...filters, page: 2 })));
  assert.equal(requests.length, 2);
  assert.equal(requests[0].variables.studios[0], 569);
  assert.equal(requests[0].variables.minScore, 80);
  assert.equal(requests[0].variables.year, "2025%");
  assert.equal(requests[0].variables.seasonYear, undefined);
  assert.equal(first.pageInfo.hasNextPage, true);
  assert.equal(cached.pageInfo.page, 1);
  assert.equal(second.pageInfo.page, 2);
  assert.equal(second.pageInfo.hasNextPage, false);
});

test("GraphQL errors remain errors instead of becoming successful empty results", async () => {
  const client = createClient(async () => response({ errors: [{ message: "Invalid studio filter" }] }));
  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24 })));
  assert.equal(result.media.length, 0);
  assert.equal(result.error.code, "GRAPHQL");
  assert.match(result.error.message, /could not complete this catalogue request/i);
});

test("a successful empty response remains a genuine empty result", async () => {
  const client = createClient(async () => response(pageResponse([], 1, false)));
  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24 })));
  assert.deepEqual(result.media, []);
  assert.equal(result.error, undefined);
  assert.equal(result.pageInfo.hasNextPage, false);
});

test("429 response exposes Retry-After and does not retry too early", async () => {
  let calls = 0;
  const client = createClient(async () => {
    calls += 1;
    return response({}, { status: 429, retryAfter: "7" });
  });
  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24 })));
  assert.equal(calls, 1);
  assert.equal(result.error.code, "RATE_LIMITED");
  assert.equal(result.error.retryAfterMs, 7000);
});

test("transient server errors retry a bounded number of times", async () => {
  let calls = 0;
  const client = createClient(async () => {
    calls += 1;
    return calls < 2 ? response({}, { status: 503 }) : response(pageResponse());
  });
  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24 })));
  assert.equal(calls, 2);
  assert.equal(result.media.length, 1);
});

test("network failures return an explicit retryable error instead of empty success", async () => {
  const client = createClient(async () => { throw new TypeError("fetch failed"); });
  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24 })));
  assert.equal(result.media.length, 0);
  assert.equal(result.error.code, "NETWORK");
  assert.match(result.error.message, /Unable to reach AniList/);
});

test("aborted browse requests reject rather than resolving as empty results", async () => {
  const client = createClient(async (_url, init) => new Promise((_resolve, reject) => {
    init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  }));
  const controller = new AbortController();
  const pending = client.fetchMediaList({ page: 1, perPage: 24 }, { signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, error => error.name === "AbortError");
});

test("malformed and missing nullable fields get safe card fallbacks", async () => {
  const incomplete = { id: 22, title: null, coverImage: null, genres: null, episodes: null, averageScore: null };
  const client = createClient(async () => response(pageResponse([incomplete])));
  const result = JSON.parse(JSON.stringify(await client.fetchMediaList({ page: 1, perPage: 24 })));
  assert.equal(result.media[0].title.romaji, "Anime #22");
  assert.match(result.media[0].coverImage.large, /^data:image\/svg\+xml/);
  assert.deepEqual(result.media[0].genres, []);
  assert.equal(result.media[0].episodes, null);
  assert.equal(result.media[0].averageScore, null);
});

test("studio search uses the AniList studio lookup rather than a fixed local list", async () => {
  let request;
  const client = createClient(async (_url, init) => {
    request = JSON.parse(init.body);
    return response({ data: { Page: { studios: [{ id: 569, name: "MAPPA" }, { id: 11, name: "Madhouse" }] } } });
  });
  const studios = JSON.parse(JSON.stringify(await client.fetchStudios(" MAPPA ")));
  assert.deepEqual(request.variables, { page: 1, perPage: 10, search: "MAPPA" });
  assert.deepEqual(studios, [{ id: 569, name: "MAPPA" }, { id: 11, name: "Madhouse" }]);
});

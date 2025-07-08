const NASA_API_BASE = "https://api.nasa.gov";
const EPIC_BASE = "https://epic.gsfc.nasa.gov";
const MARS_RAW_IMAGES_URL = "https://mars.nasa.gov/rss/api/";
const IMAGE_LIBRARY_URL = "https://images-api.nasa.gov/search";
const APOD_ARCHIVE_URL = "https://science.nasa.gov/wp-json/wp/v2/image-article";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MAX_CACHE_ENTRIES = 200;
const APOD_FIRST_DATE = "1995-06-16";

const cache = new Map();
const pending = new Map();

const getNasaKey = () =>
  (process.env.NASA_API_KEY || process.env.REACT_APP_NASA_API_KEY || "DEMO_KEY").trim();

const createError = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const fetchJson = async (url, timeout) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!response.ok) {
    throw createError(`${new URL(url).hostname} responded with ${response.status}`, 502);
  }
  return response.json();
};

// Fresh entries are served from memory, and an expired one is reused if NASA is down.
const cached = async (key, ttlSeconds, load) => {
  const entry = cache.get(key);
  if (entry && entry.expires > Date.now()) return entry.data;
  if (pending.has(key)) return pending.get(key);

  const request = load()
    .then((data) => {
      if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
      cache.set(key, { data, expires: Date.now() + ttlSeconds * 1000 });
      return data;
    })
    .catch((error) => {
      if (entry) return entry.data;
      throw error;
    })
    .finally(() => pending.delete(key));

  pending.set(key, request);
  return request;
};

// Start the backup source when the primary one fails or takes longer than `delay`.
const withBackup = (primary, backup, delay = 1200) => {
  let timer;
  let startBackup;
  const backupResult = new Promise((resolve, reject) => {
    startBackup = () => {
      clearTimeout(timer);
      startBackup = () => {};
      backup().then(resolve, reject);
    };
    timer = setTimeout(() => startBackup(), delay);
  });
  const primaryResult = primary().then(
    (data) => {
      clearTimeout(timer);
      return data;
    },
    (error) => {
      startBackup();
      throw error;
    }
  );
  return Promise.any([primaryResult, backupResult]);
};

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…" };

const htmlToText = (html = "") =>
  html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_ENTITIES[name.toLowerCase()] || match)
    .replace(/\uFFFD/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const toHttps = (url = "") => url.replace(/^http:/, "https:");

const shiftDate = (date, days) => {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
};

const today = () => new Date().toISOString().slice(0, 10);

const isDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value || "") && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

const normalizeApod = (item) => ({
  title: item.title,
  date: item.date,
  explanation: item.explanation,
  media_type: item.media_type,
  url: toHttps(item.url),
  thumbnail: toHttps(item.media_type === "image" ? item.url : item.thumbnail_url),
});

const fetchApodApi = async (params, timeout) => {
  const query = new URLSearchParams({ ...params, thumbs: "true", api_key: getNasaKey() });
  const data = await fetchJson(`${NASA_API_BASE}/planetary/apod?${query}`, timeout);
  return (Array.isArray(data) ? data : [data]).map(normalizeApod);
};

// The same pictures are published on science.nasa.gov, which stays up when the APOD API is down.
const fetchApodArchive = async (params, { withExplanation = false } = {}) => {
  const fields = ["id", "date", "slug", "title", "_links", "_embedded"];
  if (withExplanation) fields.push("content");
  const query = new URLSearchParams({
    search: "APOD",
    _embed: "wp:featuredmedia",
    _fields: fields.join(","),
    ...params,
  });
  const posts = await fetchJson(`${APOD_ARCHIVE_URL}?${query}`, 20000);

  return posts
    .filter((post) => /^apod-\d{4}-/.test(post.slug))
    .map((post) => {
      const media = post._embedded?.["wp:featuredmedia"]?.[0];
      const sizes = media?.media_details?.sizes || {};
      const description = post.content?.rendered.match(
        /media-detail-hero__description">([\s\S]*?)<\/p>/
      )?.[1];

      return {
        title: htmlToText(post.title.rendered).replace(/^APOD:.*?\d{4}\s+\w+\s+\d+\s*[–-]\s*/, ""),
        date: post.date.slice(0, 10),
        explanation: htmlToText(description)
          .replace(/^Explanation:\s*/, "")
          .replace(/\s*Tomorrow['’]s (image|picture):.*$/i, ""),
        media_type: "image",
        url: sizes.large?.source_url || media?.source_url,
        thumbnail: sizes["card-sm"]?.source_url || media?.source_url,
      };
    })
    .filter((item) => item.url);
};

const getApod = () =>
  cached("apod", HOUR, async () => {
    const [apod] = await withBackup(
      () => fetchApodApi({}, 10000),
      async () => {
        const items = await fetchApodArchive({ per_page: "1" }, { withExplanation: true });
        if (!items.length) throw createError("No picture was found.", 502);
        return items;
      }
    );
    return apod;
  });

const getRandomArchive = async () => {
  // About 11,000 pictures are available, so pick two random pages of them.
  const pages = [0, 1].map(() => String(1 + Math.floor(Math.random() * 200)));
  const results = await Promise.all(
    pages.map((page) => fetchApodArchive({ per_page: "48", page }))
  );
  const items = results.flat();
  if (!items.length) throw createError("The gallery is empty.", 502);
  return [...new Map(items.map((item) => [item.date, item])).values()];
};

const getGallery = ({ start, end }) => {
  if (!start && !end) {
    return cached("gallery", HOUR, () =>
      withBackup(() => fetchApodApi({ count: "97" }, 12000), getRandomArchive)
    );
  }
  if (!isDate(start) || !isDate(end)) throw createError("Invalid date range.", 400);

  const lastDate = end > today() ? today() : end;
  let firstDate = start < APOD_FIRST_DATE ? APOD_FIRST_DATE : start;
  if (firstDate > lastDate) return [];
  // Keep long ranges to the latest 100 pictures.
  if (shiftDate(lastDate, -99) > firstDate) firstDate = shiftDate(lastDate, -99);

  return cached(`gallery:${firstDate}:${lastDate}`, DAY, async () => {
    const items = await withBackup(
      () => fetchApodApi({ start_date: firstDate, end_date: lastDate }, 12000),
      () =>
        fetchApodArchive({
          per_page: "100",
          after: `${shiftDate(firstDate, -1)}T23:59:59`,
          before: `${shiftDate(lastDate, 1)}T00:00:00`,
        })
    );
    return [...items].sort((a, b) => b.date.localeCompare(a.date));
  });
};

const getEpic = () =>
  cached("epic", HOUR, async () => {
    const images = await fetchJson(`${EPIC_BASE}/api/natural`, 15000);
    return images.slice(0, 5).map((image) => {
      const folder = `${EPIC_BASE}/archive/natural/${image.date.split(" ")[0].replaceAll("-", "/")}`;
      return {
        id: image.identifier,
        date: image.date,
        // The JPG is about 12 times smaller than the PNG at the same visible quality.
        url: `${folder}/jpg/${image.image}.jpg`,
        thumbnail: `${folder}/thumbs/${image.image}.jpg`,
      };
    });
  });

const getMarsPhotos = () =>
  cached("mars", HOUR, async () => {
    const query = new URLSearchParams({
      feed: "raw_images",
      category: "msl",
      feedtype: "json",
      num: "10",
      page: "0",
      search: "FHAZ_LEFT_B",
      extended: "sample_type::full,",
    });
    const data = await fetchJson(`${MARS_RAW_IMAGES_URL}?${query}`, 20000);
    return data.images.map((image) => ({
      id: image.imageid,
      sol: image.sol,
      date: image.date_taken_utc?.slice(0, 10),
      camera: "Front Hazard Avoidance Camera",
      rover: "Curiosity",
      url: toHttps(image.image_files.medium),
    }));
  });

const getAsteroids = () =>
  cached(`neo:${today()}`, HOUR, async () => {
    const query = new URLSearchParams({
      start_date: today(),
      end_date: today(),
      api_key: getNasaKey(),
    });
    const url = `${NASA_API_BASE}/neo/rest/v1/feed?${query}`;
    const data = await withBackup(
      () => fetchJson(url, 12000),
      () => fetchJson(url, 12000),
      3000
    );
    return Object.values(data.near_earth_objects)
      .flat()
      .map((asteroid) => {
        const approach = asteroid.close_approach_data[0];
        return {
          id: asteroid.id,
          name: asteroid.name,
          diameter: asteroid.estimated_diameter.meters.estimated_diameter_max,
          hazardous: asteroid.is_potentially_hazardous_asteroid,
          date: approach?.close_approach_date,
          distanceKm: Math.round(Number(approach?.miss_distance?.kilometers)) || null,
        };
      });
  });

const searchImages = ({ q }) => {
  const query = (q || "").trim().slice(0, 120);
  if (!query) throw createError("A search term is required.", 400);

  return cached(`search:${query.toLowerCase()}`, DAY, async () => {
    const params = new URLSearchParams({ q: query, media_type: "image", page_size: "24" });
    const data = await fetchJson(`${IMAGE_LIBRARY_URL}?${params}`, 12000);
    return data.collection.items
      .map((item) => {
        const details = item.data?.[0] || {};
        const preview = item.links?.find((link) => link.rel === "preview") || item.links?.[0];
        return {
          title: details.title,
          description: htmlToText(details.description).slice(0, 300),
          date: details.date_created?.slice(0, 10),
          imageUrl: toHttps(preview?.href),
        };
      })
      .filter((item) => item.title && item.imageUrl);
  });
};

const RESOURCES = {
  apod: { load: getApod, maxAge: HOUR },
  gallery: { load: getGallery, maxAge: HOUR },
  epic: { load: getEpic, maxAge: HOUR },
  mars: { load: getMarsPhotos, maxAge: HOUR },
  neo: { load: getAsteroids, maxAge: HOUR },
  search: { load: searchImages, maxAge: DAY },
};

const getNasaResource = async (name, params = {}) => {
  const resource = Object.hasOwn(RESOURCES, name || "") ? RESOURCES[name] : null;
  if (!resource) throw createError("Unknown NASA resource.", 404);
  return { data: await resource.load(params), maxAge: resource.maxAge };
};

module.exports = { getNasaResource };

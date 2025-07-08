const { getNasaResource } = require("./_lib/nasa");

module.exports = async (req, res) => {
  const { resource, ...params } = req.query;

  try {
    const { data, maxAge } = await getNasaResource(resource, params);
    res.setHeader(
      "Cache-Control",
      `public, max-age=300, s-maxage=${maxAge}, stale-while-revalidate=86400, stale-if-error=86400`
    );
    res.status(200).json(data);
  } catch (error) {
    const statusCode = error.statusCode || 502;
    if (statusCode >= 500) console.error("NASA API Error:", resource, error.errors || error.message);
    res.setHeader("Cache-Control", "no-store");
    res.status(statusCode).json({
      error: statusCode < 500 ? error.message : "NASA data is currently unavailable. Please try again later.",
    });
  }
};

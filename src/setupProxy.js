// Runs the serverless functions in /api during `npm start`.
const nasaHandler = require("../api/nasa");

module.exports = (app) => {
  app.get("/api/nasa", nasaHandler);
};

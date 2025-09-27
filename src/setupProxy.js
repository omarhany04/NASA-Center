// Runs the serverless functions in /api during `npm start`.
const express = require("express");
const nasaHandler = require("../api/nasa");
const chatHandler = require("../api/chat");

module.exports = (app) => {
  app.get("/api/nasa", nasaHandler);
  app.all("/api/chat", express.json(), chatHandler);
};

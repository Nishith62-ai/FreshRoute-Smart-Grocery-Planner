
const express = require("express");
const router = express.Router();

const { optimizeShopping } = require("../controllers/optimizerController");

router.post("/", optimizeShopping);

module.exports = router;

const express = require("express");
const router = express.Router();

const { getStores, getStoreById, getNearbyStores, getCategories } = require("../controllers/storeController");

// Static routes must be declared before "/:id".
router.get("/nearby", getNearbyStores);
router.get("/categories", getCategories);
router.get("/", getStores);
router.get("/:id", getStoreById);

module.exports = router;

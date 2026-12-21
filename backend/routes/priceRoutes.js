
const express = require("express");
const router = express.Router();

const {
  getPrices,
  getPriceById,
  createPrice,
  updatePrice,
  deletePrice,
  comparePrices
} = require("../controllers/priceController");

// Keep the static route before /:id
router.get("/compare/:productId", comparePrices);

router.route("/")
  .get(getPrices)
  .post(createPrice);

router.route("/:id")
  .get(getPriceById)
  .put(updatePrice)
  .delete(deletePrice);

module.exports = router;

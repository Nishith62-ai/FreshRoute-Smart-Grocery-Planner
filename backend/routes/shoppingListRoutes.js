const express = require("express");
const router = express.Router();

const {
  getShoppingLists,
  getShoppingListById,
  createShoppingList,
  updateShoppingList,
  deleteShoppingList,
  addItem,
  updateItem,
  removeItem
} = require("../controllers/shoppingListController");

router.get("/", getShoppingLists);
router.post("/", createShoppingList);
router.get("/:id", getShoppingListById);
router.put("/:id", updateShoppingList);
router.delete("/:id", deleteShoppingList);

router.post("/:id/items", addItem);
router.put("/:id/items/:itemId", updateItem);
router.delete("/:id/items/:itemId", removeItem);

module.exports = router;

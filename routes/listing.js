const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const ExpressError = require("../utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("../schema.js");
const Listing = require("../models/Listing.js");
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listings.js");
const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });


// ✅ 1️⃣ SEARCH ROUTE FIRST
router.get("/search", async (req, res) => {
  const query = req.query.query?.trim();

  try {
    let listings;

    if (!query) {
      listings = await Listing.find(); // if search box empty, show all
    } else {
      const priceNumber = Number(query);

      listings = await Listing.find({
        $or: [
          { title: { $regex: query, $options: "i" } }, // case-insensitive match
          ...(isNaN(priceNumber) ? [] : [{ price: priceNumber }])
        ]
      });
    }

    res.render("listings/index", { allListings: listings });
  } catch (err) {
    console.error("🔥 Search error:", err);
    res.status(500).send("Server Error");
  }
});


// ✅ 2️⃣ FORM TO CREATE NEW LISTING
router.get("/new", isLoggedIn, listingController.renderNewForm);


// ✅ 3️⃣ ALL LISTINGS + CREATE NEW
router.route("/")
  .get(wrapAsync(listingController.index))
  .post(
    isLoggedIn,
    upload.single("image"),
    validateListing,
    wrapAsync(listingController.createListing)
  );


// ✅ 4️⃣ EDIT FORM (before :id)
router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(listingController.renderEditForm));


// ✅ 5️⃣ DYNAMIC ROUTE LAST (show, update, delete)
router.route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(
    isLoggedIn,
    isOwner,
    upload.single("image"),
    validateListing,
    wrapAsync(listingController.updateListing)
  )
  .delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));


module.exports = router;

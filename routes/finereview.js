const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync");
const ExpressError = require("../utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("../schema.js");

const Review = require("../models/review.js");
const Listing = require("../models/Listing.js");
const { validateReview, isLoggedIn, isReviewAuthor } = require("../middleware.js")
const reviewController = require("../controllers/reviews.js");



//post review route
router.post("/", isLoggedIn, validateReview, wrapAsync(reviewController.createReview));


//Delete review route (DELETE via method-override)
router.delete("/:reviewId", isLoggedIn, isReviewAuthor ,wrapAsync(reviewController.destroyReview));

// Fallback: accept POST to /:reviewId/delete in case method-override isn't applied
router.post("/:reviewId/delete", isLoggedIn, isReviewAuthor, wrapAsync(reviewController.destroyReview));


module.exports = router;
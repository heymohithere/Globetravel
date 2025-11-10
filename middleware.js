const Listing = require("./models/Listing.js")
const Review = require("./models/review.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schema.js");


module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be logged in to create a listing");
        return res.redirect("/login");
    }
    next();
}


module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
};


module.exports.isOwner = async (req, res, next) => {
    try {
        let { id } = req.params;
        const listing = await Listing.findById(id);
        // Use req.user if available; fall back to res.locals.currUser
        const userId = (req.user && req.user._id) || (res.locals.currUser && res.locals.currUser._id);

        if (!listing) {
            req.flash("error", "Listing does not exist");
            return res.redirect(`/listings`);
        }

        if (!userId) {
            req.flash("error", "You must be logged in to perform that action");
            return res.redirect(`/login`);
        }

        // listing.owner may be ObjectId or populated object. Normalize to string.
        const ownerId = listing.owner && listing.owner._id ? listing.owner._id : listing.owner;

        if (!ownerId || ownerId.toString() !== userId.toString()) {
            req.flash("error", "You don't have permission to edit");
            return res.redirect(`/listings/${id}`);
        }

        // Authorized
        next();
    } catch (err) {
        next(err);
    }
};


module.exports.validateListing = (req, res, next) => {
    let { error } = listingSchema.validate(req.body, { abortEarly: false, errors: { wrap: { label: '' } } });
    if (error) {
        // Clean up error messages for user-friendly display
        let errMsg = error.details.map(el => el.message.replace(/["']/g, "")).join(", ");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};

module.exports.validateReview = (req, res, next) => {
    let { error } = reviewSchema.validate(req.body, { abortEarly: false, errors: { wrap: { label: '' } } });
    if (error) {
        let errMsg = error.details.map(el => el.message.replace(/["']/g, "")).join(", ");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};


module.exports.isReviewAuthor = async (req,res,next) => {
    try {
        let { id, reviewId } = req.params;
        let review = await Review.findById(reviewId);
        const userId = (req.user && req.user._id) || (res.locals.currUser && res.locals.currUser._id);

        if (!review) {
            req.flash("error", "Review not found");
            return res.redirect(`/listings/${id}`);
        }

        if (!userId) {
            req.flash("error", "You must be logged in to perform that action");
            return res.redirect(`/login`);
        }

        const authorId = review.author && review.author._id ? review.author._id : review.author;
        if (!authorId || authorId.toString() !== userId.toString()) {
           req.flash("error","You are not the author of this review");
           return res.redirect(`/listings/${id}`);
        }

        next();
    } catch (err) {
        next(err);
    }
} 
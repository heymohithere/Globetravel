const Listing = require("../models/Listing");

module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: { path: "author" },
        })
        .populate("owner");

    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }

    res.render("listings/show.ejs", { listing });
};

// ✅ FIXED CREATE LOGIC
module.exports.createListing = async (req, res) => {
    try {
        // 🔒 ensure an image was uploaded
        if (!req.file) {
            req.flash("error", "Please upload an image.");
            return res.redirect("/listings/new");
        }

        // 🆕 create a new Listing instance with form data
        const newListing = new Listing(req.body.listing);

        // 🧍 assign the logged-in user as the owner
        newListing.owner = req.user && req.user._id;

        // ☁️ store image details (Cloudinary or local fallback)
        newListing.image = {
            url: req.file.path,       // ✅ Cloudinary URL (https://res.cloudinary.com/...)
            filename: req.file.filename // ✅ Cloudinary filename (e.g., GlobeTravel_Images/abc123.jpg)
        };

        await newListing.save();

        console.log("✅ Listing created:", newListing.image);

        req.flash("success", "New Listing Created!");
        res.redirect(`/listings/${newListing._id}`);
    } catch (err) {
        console.error("❌ Error creating listing:", err);
        req.flash("error", "Failed to create listing.");
        res.redirect("/listings/new");
    }
};


module.exports.renderEditForm = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  let originalImageUrl = listing.image.url;
  if (originalImageUrl && originalImageUrl.includes("/upload/")) {
    originalImageUrl = originalImageUrl.replace("/upload/", "/upload/w_250/");
  }

  res.render("listings/edit", { listing, originalImageUrl });
};


module.exports.updateListing = async (req, res) => {
  try {
    const { id } = req.params;

    // update text fields first
    let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing }, { new: true });

    // if a new file is uploaded, update image field
    if (req.file) {
      const url = req.file.path;        // ✅ Cloudinary URL
      const filename = req.file.filename; // ✅ Cloudinary filename

      listing.image = { url, filename }; // ✅ assign to document
      await listing.save();              // ✅ save changes to DB
    }

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
  } catch (err) {
    console.error("❌ Error updating listing:", err);
    req.flash("error", "Failed to update listing.");
    res.redirect(`/listings/${id}/edit`);
  }
};


module.exports.destroyListing = async (req, res) => {
    const { id } = req.params;
    const deletedListing = await Listing.findById(id);
    if (!deletedListing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
};

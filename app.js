if (process.env.NODE_ENV != "production") {
    require("dotenv").config();
}

console.log(process.env);

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/Listing.js");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapAsync");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schema.js");
const session = require("express-session");
const MongoStore = require('connect-mongo');
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/finereview.js");
const userRouter = require("./routes/user.js");



mongoose.connect(process.env.ATLASDB_URL, {
  dbName: "Globetravel",
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log("✅ MongoDB Atlas connected successfully");
  console.log("Connected host:", mongoose.connection.host);
  console.log("Database name:", mongoose.connection.name);
})
.catch(err => console.error("❌ MongoDB connection error:", err));


// ---------- VIEW + ENGINE SETUP ----------
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ---------- CORE MIDDLEWARE ----------
app.use(express.urlencoded({ extended: true })); // parses form data
app.use(methodOverride("_method")); // enables ?_method=PUT / DELETE

// ✅ Logger placed AFTER methodOverride so we see final HTTP method
app.use((req, res, next) => {
  console.log(`REQ -> ${req.method} ${req.originalUrl}`);
  if (Object.keys(req.body || {}).length) {
    console.log("  body:", req.body);
  }
  next();
});

app.use(express.static(path.join(__dirname, "/public")));

// Ensure uploads directory exists and serve it at /uploads
const fs = require("fs");
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use("/uploads", express.static(uploadsDir));


const store = MongoStore.create({
  mongoUrl: process.env.ATLASDB_URL,   
  crypto: {
    secret: process.env.SECRET,
  },
  touchAfter: 24 * 3600,
});


store.on("error",() => {
  console.log("error in mongo session store",err);
})

const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
  },
};



app.use(session(sessionOptions));
app.use(flash());


// ---------- PASSPORT CONFIG ----------
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// ---------- FLASH + USER LOCALS ----------
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});

// ---------- TEST ROUTE ----------
// app.get("/", (req, res) => {
//   res.send("Hi, I am Root");
// });

// ---------- DEMO USER ROUTE ----------
app.get("/demouser", async (req, res) => {
  try {
    const username = "delta-student";
    let existing = await User.findOne({ username });
    if (existing) {
      return res.send({ message: "Demo user already exists", user: existing });
    }

    let fakeUser = new User({
      email: "student@gmail.com",
      username: username,
    });

    let registeredUser = await User.register(fakeUser, "helloworld");
    res.send(registeredUser);
  } catch (err) {
    console.error("Error creating demo user:", err);
    res.status(500).send({ error: err.message });
  }
});

// ---------- ROUTES ----------
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

// ---------- 404 HANDLER ----------
app.use((req, res, next) => {
  console.warn(
    `404 - No route matched: ${req.method} ${req.originalUrl} - user=${
      req.user ? req.user.username : "anon"
    }`
  );
  const err = new ExpressError(404, "Page Not Found!");
  next(err);
});

// ---------- ERROR HANDLER ----------
app.use((err, req, res, next) => {
  let { statusCode = 500, message = "Something went wrong!" } = err;
  res.status(statusCode).render("listings/error.ejs", {
    message,
    statusCode,
    err,
  });
});

// ---------- START SERVER ----------
app.listen(8080, () => {
  console.log("Listening to the port 8080");
});

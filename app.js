const express = require("express");
const cors = require("cors");
const multer = require("multer");
const Joi = require("joi");
const mongoose = require("mongoose");
require("dotenv").config();
const app = express();
app.use(express.static("public"));
app.use(express.json());
app.use(cors());

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/images/");
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  },
});

const upload = multer({ storage: storage });

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("connected to mongodb");
  })
  .catch((error) => {
    console.log("couldn't connect to mongodb", error);
  });

const bookSchema = new mongoose.Schema({
  title: String,
  author: String,
  description: String,
  genre: String,
  available: Boolean,
  img_name: String,
});

const Book = mongoose.model("Book", bookSchema);

app.get("/api/books", async (req, res) => {
  const books = await Book.find();
  res.send(books);
});

app.get("/api/books/:id", async (req, res) => {
  const book = await Book.findById(req.params.id);
  res.send(book);
});

app.post("/api/books", upload.single("img"), async (req, res) => {
  const result = validateBook(req.body);

  if (result.error) {
    console.log("Error in validation");
    res.status(400).send(result.error.details[0].message);
    return;
  }

  const book = new Book({
    title: req.body.title,
    author: req.body.author,
    description: req.body.description,
    genre: req.body.genre,
    available: req.body.available === "true" || req.body.available === true,
  });

  if (req.file) {
    book.img_name = req.file.filename;
  }

  const newBook = await book.save();
  
  res.status(200).send(newBook);
});

app.put("/api/books/:id", upload.single("img"), async (req, res) => {
  const result = validateBook(req.body);

  if (result.error) {
    console.log("Error in validation");
    res.status(400).send(result.error.details[0].message);
    return;
  }

  const fieldsToUpdate = {
    title: req.body.title,
    author: req.body.author,
    description: req.body.description,
    genre: req.body.genre,
    available: req.body.available === "true" || req.body.available === true,
  };

  if (req.file) {
    fieldsToUpdate.img_name = req.file.filename;
  }

  const success = await Book.updateOne({ _id: req.params.id }, fieldsToUpdate);

  if (!success) {
    res.status(404).send("Book not found");
    return;
  }

  const book = await Book.findById(req.params.id);
  res.status(200).send(book);
});

app.delete("/api/books/:id", async (req, res) => {
  const book = await Book.findByIdAndDelete(req.params.id);

  if (!book) {
    res.status(404).send("The book you wanted to delete is not available");
    return;
  }

  res.status(200).send(book);
});

const validateBook = (book) => {
  const schema = Joi.object({
    _id: Joi.allow(""),
    title: Joi.string().min(3).required(),
    author: Joi.string().required(),
    description: Joi.string().min(5).required(),
    genre: Joi.string().required(),
    available: Joi.allow(""),
    img: Joi.allow(""),
  });

  return schema.validate(book);
};

app.listen(3001, () => {
  console.log("Server is up and running");
});
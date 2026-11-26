const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

// Base URL of this server, used by the Axios calls below
const baseUrl = (req) => `${req.protocol}://${req.get('host')}`;

// Internal data endpoint: returns the whole book list (consumed through Axios)
public_users.get('/internal/books', (req, res) => {
    return res.status(200).json(books);
});

// Register a new user
public_users.post("/register", (req,res) => {
    const username = req.body.username;
    const password = req.body.password;

    if (!username || !password) {
        return res.status(400).json({message: "Username and password are required"});
    }
    if (!isValid(username)) {
        return res.status(409).json({message: "User already exists!"});
    }

    users.push({ username: username, password: password });
    return res.status(200).json({message: "User successfully registered. Now you can login"});
});

// Get the book list available in the shop (async/await with Axios)
public_users.get('/', async function (req, res) {
    try {
        const response = await axios.get(`${baseUrl(req)}/internal/books`);
        return res.status(200).send(JSON.stringify(response.data, null, 4));
    } catch (error) {
        return res.status(500).json({message: "Error retrieving the book list"});
    }
});

// Get book details based on ISBN (async/await with Axios)
public_users.get('/isbn/:isbn', async function (req, res) {
    const isbn = req.params.isbn;
    try {
        const response = await axios.get(`${baseUrl(req)}/internal/books`);
        const book = response.data[isbn];
        if (!book) {
            return res.status(404).json({message: `Book with ISBN ${isbn} not found`});
        }
        return res.status(200).send(JSON.stringify(book, null, 4));
    } catch (error) {
        return res.status(500).json({message: "Error retrieving the book by ISBN"});
    }
});

// Get book details based on author (Promise callbacks with Axios)
public_users.get('/author/:author', function (req, res) {
    const author = req.params.author.toLowerCase();
    axios.get(`${baseUrl(req)}/internal/books`)
        .then((response) => {
            const allBooks = response.data;
            const booksByAuthor = Object.keys(allBooks)
                .filter((isbn) => allBooks[isbn].author.toLowerCase() === author)
                .map((isbn) => ({ isbn: isbn, title: allBooks[isbn].title, reviews: allBooks[isbn].reviews }));

            if (booksByAuthor.length === 0) {
                return res.status(404).json({message: "No books found for this author"});
            }
            return res.status(200).send(JSON.stringify({ booksbyauthor: booksByAuthor }, null, 4));
        })
        .catch(() => res.status(500).json({message: "Error retrieving the books by author"}));
});

// Get all books based on title (async/await with Axios)
public_users.get('/title/:title', async function (req, res) {
    const title = req.params.title.toLowerCase();
    try {
        const response = await axios.get(`${baseUrl(req)}/internal/books`);
        const allBooks = response.data;
        const booksByTitle = Object.keys(allBooks)
            .filter((isbn) => allBooks[isbn].title.toLowerCase() === title)
            .map((isbn) => ({ isbn: isbn, author: allBooks[isbn].author, reviews: allBooks[isbn].reviews }));

        if (booksByTitle.length === 0) {
            return res.status(404).json({message: "No books found with this title"});
        }
        return res.status(200).send(JSON.stringify({ booksbytitle: booksByTitle }, null, 4));
    } catch (error) {
        return res.status(500).json({message: "Error retrieving the books by title"});
    }
});

//  Get book review
public_users.get('/review/:isbn', function (req, res) {
    const isbn = req.params.isbn;
    const book = books[isbn];

    if (!book) {
        return res.status(404).json({message: `Book with ISBN ${isbn} not found`});
    }
    if (Object.keys(book.reviews).length === 0) {
        return res.status(200).json({message: "No reviews found for this book."});
    }
    return res.status(200).send(JSON.stringify(book.reviews, null, 4));
});

module.exports.general = public_users;

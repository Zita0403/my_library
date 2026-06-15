import express, { json } from "express";
import axios from "axios";
import bodyParser from "body-parser";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = 3000;

const db = new pg.Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

const API_baseURL = "https://openlibrary.org/api/books"

app.get("/", async (req, res) => {
    const result = await db.query("SELECT * FROM read_books ORDER BY id DESC");
    res.render("index.ejs", {books: result.rows, page: "index"});
});

app.get("/details/:id", async (req, res) => {
    const {id} = req.params;
    console.log(id);

    try {
        const result = await db.query(`SELECT * FROM read_books WHERE id = $1`, [id]);
        const book = result.rows[0];
        console.log(book);
        res.render("details.ejs", { book, page: "details"});
        
    } catch (error) {
        console.log(error);
        
    }
    
    
});

app.post("/add-book", async(req, res) => {
    let {isbn, title, author, year, pages} = req.body;
    year = year ? parseInt(year) : null;
    pages = pages ? parseInt(pages) : null;
    console.log(isbn, title, author, year, pages);
    let coverURL = null;
  
    try {
        const response = await axios.get(`${API_baseURL}?bibkeys=ISBN:${isbn}&format=json&jscmd=data`)

        const data = response.data[`ISBN:${isbn}`];

        if (data && data.cover) {
            coverURL = data.cover.medium || data.cover.large || data.cover.small;
        } else {
            coverURL = "/images/no-cover.png";
        }

        await db.query(
            "INSERT INTO read_books (isbn, title, author, year, pages, review, cover_url) VALUES ($1, $2, $3, $4, $5, $6, $7)",
            [isbn, title, author, year, pages, null, coverURL]
        );

        res.redirect("/");

    } catch (error) {
        console.log(error);
    } 
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
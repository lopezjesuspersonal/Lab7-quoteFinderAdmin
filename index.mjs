import express from 'express';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import session from 'express-session';

const app = express();

// session configuration
app.set('trust proxy', 1) // trust first proxy
app.use(session({
    secret: 'cst336',
    resave: false,
    saveUninitialized: true,
    // cookie: { secure: true } //only works in web servers
}))
app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool
const pool = mysql.createPool({
    host: "ofcmikjy9x4lroa2.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "h78k5ltyktqotgqk",
    password: "a5pcfmjh364kx1ka",
    database: "r25dzn7w49iqs2aj",
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.get('/', isUserAuthenticated, (req, res) => {
    res.render('home.ejs')
});

app.get('/authors', isUserAuthenticated, async (req, res) => {
    let sql = `SELECT authorId, firstName, lastName
               FROM authors
               ORDER BY lastName`
    const [authors] = await pool.query(sql)
    res.render('authors.ejs', {authors})
});

// Displays form to add a new author
app.get('/addAuthor', isUserAuthenticated, (req, res) => {
    res.render('addAuthor.ejs')
});

// Stores author data into the database ////////// body when post query when get
app.post('/addAuthor', isUserAuthenticated, async (req, res) => {
    let firstName = req.body.firstName
    let lastName = req.body.lastName
    let dob = req.body.dob
    let dod = req.body.dod
    let sex = req.body.sex
    let profession = req.body.profession
    let country = req.body.country
    let portrait = req.body.portrait
    let bio = req.body.biography
    let sql = `INSERT INTO authors
               (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    let sqlParams = [firstName, lastName, dob, dod, sex, profession, country, portrait, bio]
    const [rows] = await pool.query(sql, sqlParams)
    res.render('addAuthor.ejs')
});

// displays form to update a specific author
app.get('/updateAuthor', isUserAuthenticated, async (req, res) => {
    let authorId = req.query.id
    let sql = `SELECT *, 
               DATE_FORMAT(dob, '%Y-%m-%d') ISOdob, 
               DATE_FORMAT(dod, '%Y-%m-%d') ISOdod 
               FROM authors
               WHERE authorId = ?`
    const [authorInfo] = await pool.query(sql, [authorId])
    res.render('updateAuthor.ejs', {authorInfo})
});

app.post('/updateAuthor', isUserAuthenticated, async (req, res) => {
    let authorId = req.body.authorId
    let fName = req.body.firstName
    let lName = req.body.lastName
    let dob = req.body.dob
    let dod = req.body.dod
    let sex = req.body.sex
    let profession = req.body.profession
    let country = req.body.country
    let portrait = req.body.portrait
    let bio = req.body.biography
    let sql = `UPDATE authors 
               SET firstName = ?,
                   lastName = ?,
                   dob = ?,
                   dod = ?,
                   sex = ?,
                   profession = ?,
                   country = ?,
                   portrait = ?,
                   biography = ?
               WHERE authorId = ?`
    let sqlParams = [fName, lName, dob, dod, sex, profession, country, portrait, bio, authorId]
    const [row] = await pool.query(sql, sqlParams)
    res.redirect('/authors') //displays the list of authors
});

app.get('/deleteAuthor', isUserAuthenticated, async (req, res) => {
    let authorId = req.query.id
    // console.log(authorId)
    let sql = `DELETE FROM authors
               WHERE authorId = ?`
    const [del] = await pool.query(sql, [authorId])
    res.redirect('/authors')
});

app.get('/quotes', isUserAuthenticated, async (req, res) => {
    let sql = `SELECT quoteId, quote
               FROM quotes`
    const [quotes] = await pool.query(sql)
    res.render('quotes.ejs', {quotes})
});

// Displays form to add a new quote
app.get('/addQuote', isUserAuthenticated, async (req, res) => {
    // get list of authors and pass it
    let sqlAuthors = `SELECT authorId, firstName, lastName
                      FROM authors
                      ORDER BY lastName`
    // get list of categories and pass it
    let sqlCategories = `SELECT DISTINCT category FROM quotes`

    const[authors] = await pool.query(sqlAuthors)
    const[categories] = await pool.query(sqlCategories)
    res.render('addQuote.ejs', {authors, categories}) // , {authors, categories}
});

// Stores quote into the database
app.post('/addQuote', isUserAuthenticated, async (req, res) => {
    // get list of authors and pass it
    let sqlAuthors = `SELECT authorId, firstName, lastName
                      FROM authors
                      ORDER BY lastName`
    // get list of categories and pass it
    let sqlCategories = `SELECT DISTINCT category FROM quotes`

    const[authors] = await pool.query(sqlAuthors)
    const[categories] = await pool.query(sqlCategories)

    let quote = req.body.quote
    let author = req.body.authorId
    let category = req.body.category
    let likes = req.body.likes
    let sql = `INSERT INTO quotes
               (quote, authorId, category, likes)
               VALUES (?, ?, ?, ?)`
    let sqlParams = [quote, author, category, likes]
    const [rows] = await pool.query(sql, sqlParams)
    res.render('addQuote.ejs', {authors, categories})
});

// displays form to update the quote selected
app.get('/updateQuote', isUserAuthenticated, async (req, res) => {
    let quoteId = req.query.quoteId
    let sql = `SELECT * 
               FROM quotes 
               WHERE quoteId = ?`
    const [quoteInfo] = await pool.query(sql, [quoteId])

    let sqlAuthors = `SELECT authorId, firstName, lastName
                      FROM authors`
    const [authors] = await pool.query(sqlAuthors)

    let sqlCategories = `SELECT DISTINCT category FROM quotes`
    const[categories] = await pool.query(sqlCategories)
    
    res.render('updateQuote.ejs', {quoteInfo, authors, categories})
});

app.post('/updateQuote', isUserAuthenticated, async (req, res) => {
    let quoteId = req.body.quoteId
    let quote = req.body.quote
    let authorId = req.body.authorId
    let category = req.body.category
    let likes = req.body.likes
    let sql = `UPDATE quotes
               SET quote = ?,
                   authorId = ?,
                   category = ?,
                   likes = ?
               WHERE quoteId = ?`
    let sqlParams = [quote, authorId, category, likes, quoteId]
    const [row] = await pool.query(sql, sqlParams)
    res.redirect('/quotes')
});

app.get('/deleteQuote', isUserAuthenticated, async (req, res) => {
    let quoteId = req.query.quoteId
    let sql = `DELETE FROM quotes
               WHERE quoteId = ?`
    const [del] = await pool.query(sql, [quoteId])
    res.redirect('/quotes')
});

app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error!");
    }
});//dbTest

app.get('/logout', (req, res) => {
    req.session.destroy()
    res.redirect('/loginProcess')
});

app.get('/loginProcess', (req, res) => {
    res.render('loginPage.ejs')
});

app.post('/loginProcess', async (req, res) => {
    let username = req.body.username
    let password = req.body.password

    let hashedPassword = ""
    let sql = `SELECT *
               FROM users
               WHERE username = ?`
    const [rows] = await pool.query(sql, [username])

    if (rows.length > 0) { //username exists in the table
        hashedPassword = rows[0].password
    }

    const match = await bcrypt.compare(password, hashedPassword);

    if (match) {
        req.session.isUserAuthenticated = true;
        req.session.fullName = rows[0].firstName + " " + rows[0].lastName
        res.redirect('/')
    } else {
        res.redirect('/loginProcess')
    }
})

// middleware
function isUserAuthenticated(req, res, next) {
    if (req.session.isUserAuthenticated) {
        next()
    } else {
        res.redirect('/loginProcess')
    }
}

app.listen(3000, () => {
    console.log("Express server running")
})
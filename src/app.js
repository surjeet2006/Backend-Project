import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'

const app = express()

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}))

// When your frontend sends JSON data to the backend, Express converts it into a JavaScript object accessible through req.body.
app.use(express.json({limit: "16kb"}))  // Parses incoming JSON request bodies.


app.use(express.urlencoded({extended: true, limit: "16kb"}))  //  Parses incoming URL-encoded form data.
// What does extended: true mean?
// It allows parsing of rich URL-encoded data, including nested objects and arrays.

app.use(express.static("public"))  // Serves static files such as: Images, CSS files, JavaScript files, HTML files, PDFs

app.use(cookieParser())


// routes import
import userRouter from './routes/user.route.js'  // userRouter--> only if in case of export default

// rotes declaration
app.use('/api/v1/users', userRouter)



export { app }

/*
## cookie-parser:
1. cookie-parser is an Express.js middleware used to read and parse cookies sent by
   the client's browser.
2. It extracts cookies from the incoming HTTP request and makes them available in req.cookies.


## CORS (Cross-Origin Resource Sharing) is a security mechanism that allows or restricts a frontend application from accessing resources on a different origin (domain, protocol, or port).

1. Why do we need CORS?
Suppose you have:
Frontend: http://localhost:5173 (React)
Backend: http://localhost:3000 (Node.js)

Your frontend sends an API request to your backend.

Because both applications use different ports, they have different origins.

The browser may block the frontend from accessing the response unless the backend allows that origin through CORS headers.

NOTE : You cannot use origin: "*" with credentials: true.
e.g :-
    app.use(cors({
        origin: "*",
        credentials: true  // NOT ALLOWED 
    }));

* Is CORS authentication?
    No, CORS is not authentication or authorization. It does not prevent direct requests from Postman, curl, or other non-browser clients.

What is a preflight request?
    Sometimes the browser sends an OPTIONS request before the actual API request.
    This is called a preflight request.
    It checks whether the server allows:
        1. The requested HTTP method (GET, POST, PUT, DELETE).
        2. The requested headers.
        3. The requesting origin.
* The CORS middleware handles preflight requests automatically for supported configurations.


*/
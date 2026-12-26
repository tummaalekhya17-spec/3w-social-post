# Round 1 technical interview — understanding the project

Be honest about how you developed the assignment and what you understand. Practice explaining each step in your own words.

## Short overview

Commonplace is a social posting application. The frontend uses React components and basic CSS. The backend exposes REST APIs through Express, and MongoDB stores users and posts. Registered users can sign in, publish a text or photo post, like a post and comment. All users can view the feed. The application uses authentication, pagination and validation.

## Important questions

1. **How does signup work?** React sends the username, email and password to the signup endpoint. The backend validates inputs, hashes the password using bcrypt, and creates a User document. Duplicate email or username is rejected.
2. **How does login work?** The API finds the email, compares the password with the hash and issues a signed JWT. The client sends this token in the Authorization header for protected calls.
3. **Why are there only two collections?** User details are in users. Every post, along with its author, image, likes and comments, is in posts. Likes and comments are embedded arrays.
4. **How do image-only posts work?** The browser compresses a selected image using canvas, converts it into a data URL and sends it as JSON. The API requires at least text or image, validates the format and saves it.
5. **How do you prevent duplicate likes?** The endpoint accepts the desired liked state. MongoDB's atomic addToSet adds the same user only once; pull removes their like when unliking.
6. **How are UI counts updated?** React optimistically changes the like count immediately and reconciles with the returned server post. Comments update with the saved server response. If a like fails the previous state is restored.
7. **How does pagination work?** The API orders posts by createdAt and _id, uses the last post as the next cursor, and returns 5 at a time. Cursor pagination avoids duplicate or skipped older posts when new ones arrive.
8. **What is CORS?** A browser security mechanism that controls which frontend origins may access an API. The server allows the configured Vercel frontend origin.
9. **How are secrets protected?** MongoDB connection strings and JWT secrets live in backend environment variables (not public GitHub or frontend code). Passwords are stored as hashes instead of plaintext.
10. **What would you improve in production?** Move images to object storage, add separate scalable reactions/comments if allowed, use HttpOnly secure cookies and stronger rate limiting, add moderation, email verification and real-time synchronization.

## Demonstration sequence

Create two accounts. Publish text-only, image-only and combined posts. Open a second account in incognito mode, like/unlike and comment on another user's post. Refresh to show persistence and test the mobile layout. Show users and posts collections in Atlas without displaying credentials.

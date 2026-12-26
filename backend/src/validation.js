export function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}
export function normalizeSignup(body = {}) {
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (!/^[a-z0-9_]{3,24}$/.test(username)) throw badRequest('Username must contain 3–24 letters, numbers or underscores.');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest('Enter a valid email address.');
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw badRequest('Password must contain at least 8 characters and no more than 72 bytes.');
  }
  return { username, email, password };
}
export function validateImage(value) {
  if (value === '' || value === undefined || value === null) return '';
  if (typeof value !== 'string') throw badRequest('Invalid image.');
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) throw badRequest('Choose a JPG, PNG or WebP image.');
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 2.5 * 1024 * 1024) throw badRequest('Image must be smaller than 2.5 MB.');
  const type = match[1];
  const valid = type === 'jpeg' ? buffer.length > 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255
    : type === 'png' ? buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw badRequest('The file is not a supported image.');
  return value;
}
export function normalizePost(body = {}) {
  if (body.text !== undefined && typeof body.text !== 'string') throw badRequest('Invalid post text.');
  const text = (body.text || '').trim();
  if (text.length > 2000) throw badRequest('A post can contain up to 2,000 characters.');
  const image = validateImage(body.image);
  if (!text && !image) throw badRequest('Add text or an image.');
  return { text, image };
}
export function normalizeComment(body = {}) {
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 500) throw badRequest('Write a comment of 1–500 characters.');
  return text;
}

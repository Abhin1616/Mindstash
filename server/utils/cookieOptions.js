const authCookieOptions = {
    httpOnly: true,
    sameSite: "None",
    secure: true,
    maxAge: 7 * 24 * 60 * 60 * 1000 // matches the 7 day token, so a browser restart does not log people out
};
export default authCookieOptions;

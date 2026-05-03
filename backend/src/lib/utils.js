import jwt from 'jsonwebtoken';


export const generateToken = (userId, res) =>
{
    const token = jwt.sign({userId}, process.env.JWT_SECRET, {
        expiresIn: "7d",

    });

    res.cookie("jwt",token, {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        httpOnly: true,
        sameSite:"strict",
        secure:process.env.NODE_ENV != "development",


    });

    return token;
}

// samesite strict CSRF attacks cross-site scripting attacks.
//  It means that the cookie will only be sent in requests originating from the same site, which helps to prevent malicious sites from making unauthorized requests on behalf of the user.
// httpOnly = true prevents XSS attacks cross-site scripting attacks.
//  It means that the cookie cannot be accessed by client-side JavaScript, which helps to protect against malicious scripts trying to steal the token.